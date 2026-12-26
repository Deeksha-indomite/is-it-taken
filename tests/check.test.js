const test = require('node:test');
const assert = require('node:assert/strict');
const {analyse,check,parse,intent,verdict} = require('../check.js');

const now = Date.parse('2026-12-26T13:00:00Z');
const url = 'https://github.com/a/project.js/issues/12';
const issue = {html_url:url,title:'Improve the docs',state:'open',assignees:[],labels:[],comments:0};
const run = (events=[], changes={}) => analyse({...issue,...changes},events,{now});
const comment = (body,login='person',days=1) => ({event:'commented',user:{login},body,
  html_url:url+'#issuecomment-99',created_at:new Date(now-days*86400000).toISOString()});
const cross = (n,extra={}) => ({event:'cross-referenced',source:{issue:{
  state:'open',html_url:'https://github.com/a/project.js/pull/'+n,number:n,pull_request:{},title:'PR '+n,...extra}}});
const response = (body, next=false) => new Response(JSON.stringify(body),{
  headers:next ? {link:'<https://api.github.com/x?page=2>; rel="next"'} : {}});

test('issue links and shorthand give the same result',()=>{
  assert.deepEqual(parse(url + '?query=1#issuecomment-99'),parse('a/project.js#12'));
  assert.deepEqual(parse('github.com/a/project.js/issues/12/'),parse(url));
});
test('reject arbitrary hosts, pull request links and invalid issue numbers',()=>{
  for(const bad of ['https://example.org/a/project/issues/12',url.replace('issues','pull'),'a/..#12','a/b#0','a/b#abc']) {
    assert.throws(()=>parse(bad));
  }
});
test('count each upstream PR once and exclude closed PRs, issues and forks',()=>{
  const events = [cross(14),cross(14),cross(55,{state:'closed'}),cross(20,{pull_request:null}),
    cross(1,{html_url:'https://github.com/fork/project.js/pull/1'})];
  const result=run(events);
  assert.deepEqual(result.prs.map(p=>p.number),[14]);
  assert.equal(verdict(result)[0],'busy');
});
test('mark explicit fix keywords separately from mentions',()=>{
  const events = [cross(15,{body:'fixes #123'}),cross(13,{body:'Fixes #12'}),
    cross(14,{body:'Closes a/project.js#12'}),cross(16,{body:'<!-- fixes #12 -->'}),
    cross(17,{body:'Resolves '+url}),cross(18,{body:'fixes a/projectXjs#12'})];
  assert.deepEqual(run(events).prs.filter(p=>p.fix).map(p=>p.number),[17,14,13]);
});
test('separate interest from work in progress',()=>{
  assert.equal(intent('I’d like to contribute to this issue. I’ll take a look.'),'Interest expressed');
  assert.equal(intent('I am currently working on this.'),'Work mentioned');
  assert.equal(intent("I'll take a look"),null);
  assert.equal(intent("Please don't assign me"),null);
  assert.equal(intent('> I want to work on this'),null);
});
test('ignore older comments and bots, count people once and recognize a withdrawal',()=>{
  const events = [comment('I want to work on this','early',31),comment('/assign','helper[bot]'),
    comment('Can I work on this?','Sam',3),comment('/assign-me','sam',2)];
  assert.equal(run(events).interest.length,1);
  assert.equal(verdict(run(events))[1],'Ask before starting');
  assert.equal(run([...events,comment('Please unassign me','Sam')]).interest.length,0);
});
test('assignments and closed or locked states change the recommendation',()=>{
  assert.equal(verdict(run())[1],'Worth exploring');
  assert.equal(verdict(run([],{assignees:[{login:'pat'}]}))[1],'Already assigned');
  assert.equal(verdict(run([],{locked:true}))[1],'Discussion locked');
  assert.equal(verdict(run([],{state:'closed'}))[1],'Issue closed');
});
test('read paginated activity and omit credentials',async()=>{
  const pages=[response(issue),response([],true),response([cross(19)])];
  const result=await check(url,async (endpoint,opts)=>{
    assert.equal(opts.credentials,'omit');
    assert.ok(endpoint.startsWith('https://api.github.com/repos/a/project.js/issues/12'));
    if(pages.length===1) assert.match(endpoint,/page=2$/);
    return pages.shift();
  });
  assert.equal(result.prs.length,1);
  assert.equal(result.partial,false);
});
test('never treat failed, truncated or incomplete timeline reads as clear',async()=>{
  for (const rest of [
    [new Response('',{status:403})],
    [response([],true),response([],true),response([],true)],
    [response([])]
  ]) {
    const pages=[response({...issue,comments:1}),...rest];
    const result=await check(url,async()=>pages.shift());
    assert.equal(result.partial,true);
    assert.equal(verdict(result)[1],'Check the full timeline');
  }
});
test('explain missing issues, GitHub limits and PR numbers',async()=>{
  await assert.rejects(check(url,async()=>new Response('',{status:404})),/unavailable/);
  await assert.rejects(check(url,async()=>new Response('',{status:429})),/limited/);
  await assert.rejects(check(url,async()=>response({...issue,pull_request:{}})),/pull request/);
});
