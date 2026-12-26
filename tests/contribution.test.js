const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const C=require('../check.js');
const Plan=require('../plans.js');
const script=fs.readFileSync(path.resolve(__dirname,'../example.js'),'utf8');
const {issue,files}=JSON.parse(vm.runInNewContext(script+'\nJSON.stringify({issue:EXAMPLE,files:SAMPLE_FILES})'));
const make=(number,...paths)=>({number,files:paths.map(filename=>({filename,additions:1,deletions:0}))});
const result=(obj,more=false)=>new Response(JSON.stringify(obj),{headers:more?{link:'<next>; rel="next"'}:{}});
const row=n=>({html_url:'https://github.com/org/project/issues/'+n,state:'open',comments:0,title:'Ticket '+n,assignees:[]});

test('repository inputs support links, shorthand and clone suffixes',()=>{
  for (const input of ['org/code','https://github.com/org/code.git','github.com/org/code/issues?q=open']) assert.equal(C.repository(input),'org/code');
  for (const bad of ['org','org/..','https://other.example/org/code','org/code/issues/2','org/code?x']) assert.throws(()=>C.repository(bad));
});
test('scout uses at most five eligible issues, omits credentials and avoids redundant issue requests',async()=>{
  const items=[{...row(1),pull_request:{}},{...row(2),assignees:[{login:'pat'}]},{...row(3),locked:true},...Array.from({length:8},(_,i)=>row(i+4))];
  let count=0;
  const reports=await C.scout('org/project','good first issue',{fetcher:async(url,options)=>{
    count++; assert.equal(options.credentials,'omit');
    if(count===1){assert.match(url,/labels=good%20first%20issue/);return result(items);}
    assert.match(url,/timeline/);return result([]);
  }});
  assert.equal(count,6);
  assert.deepEqual(reports.map(r=>r.number),[4,5,6,7,8]);
});
test('cancel stops an in-progress scan before it can return stale results',async()=>{
  const controller=new AbortController();
  await assert.rejects(C.scout('org/project','',{signal:controller.signal,fetcher:async()=>result([row(4)]),
    progress:()=>controller.abort()}),{name:'AbortError'});
});
test('quiet and busy threads swap places by goal, incomplete reads stay last',()=>{
  const clear={...issue,prs:[],interest:[]};
  const partial={...clear,partial:true};
  const ask={...clear,interest:[{}]};
  const original=[partial,clear,issue,ask];
  assert.deepEqual(C.ranked(original,'test'),[issue,clear,ask,partial]);
  assert.deepEqual(C.ranked(original,'code'),[clear,ask,issue,partial]);
  assert.equal(original[0],partial);
});
test('file comparison uses selected upstream PRs and discards patches',async()=>{
  const {number}=issue.prs[0];
  const fetcher=async url=>{
    assert.ok(url.endsWith('/pulls/'+number+'/files?per_page=100'));
    return result([{filename:'doc.md',patch:'not stored',additions:1,deletions:0}],true);
  };
  const columns=await C.changes(issue,[number,number],{fetcher});
  assert.equal(columns.length,1);
  assert.ok(!('patch' in columns[0].files[0]));
  assert.equal(C.overlap(columns).partial,true);
  await assert.rejects(C.changes(issue,[9000],{fetcher}),/Select/);
  await assert.rejects(C.changes(issue,issue.prs.slice(0,6).map(p=>p.number),{fetcher}),/Select/);
});
test('offline map reproduces the real five-PR comparison',()=>{
  const actual=C.overlap(files);
  assert.deepEqual(actual.groups,[[12919,12839],[12505,12465,12388]]);
  assert.equal(actual.shared,6);
  assert.equal(actual.rows.length,8);
  assert.deepEqual(Plan.defaults(issue,actual),[12919,12505]);
});
test('a connecting PR joins groups but matching basenames in different folders do not',()=>{
  const map=C.overlap([make(1,'src/index.ts'),make(2,'lib/index.ts'),make(3,'one.ts'),make(4,'src/index.ts','one.ts')]);
  assert.deepEqual(map.groups,[[1,3,4],[2]]);
  assert.equal(map.shared,2);
  assert.equal(map.rows.length,3);
});
test('saved snapshot detects changed PR numbers even when counts match',()=>{
  const snap=C.snapshot(issue);
  const updated={...issue,prs:[{number:99},...issue.prs.slice(1)],assignees:['new']};
  const diff=C.differences(snap,updated).join(' ');
  assert.match(diff,/Assignees changed/);assert.match(diff,/#99/);assert.match(diff,/#12919/);
  assert.deepEqual(C.differences(snap,issue),[]);
  assert.deepEqual(C.differences(snap,{...issue,state:'closed'}),['Issue closed']);
  assert.doesNotMatch(C.differences(snap,{...updated,partial:true}).join(' '),/#12919/);
});
test('test plan includes the keyboard shortcut, the chosen files, notes and checked items',()=>{
  const map=C.overlap(files);
  const ids=Plan.defaults(issue,map);
  const text=Plan.markdown(issue,map,ids,[true,false],'Observed on Linux',true);
  assert.match(text,/Ctrl \+ F/);assert.match(text,/actionToggleSearchMenu.ts/);
  assert.match(text,/pull\/12505/);assert.match(text,/\[x\]/);assert.match(text,/\[ \]/);
  assert.match(text,/Observed on Linux/);assert.match(text,/Saved example/);
});
test('a quiet thread gets a contribution checklist with no invented PRs',()=>{
  const quiet={...issue,prs:[],interest:[]};
  const text=Plan.markdown(quiet,null,Plan.defaults(quiet,null),[],'',false);
  assert.match(text,/Confirm the scope/);assert.doesNotMatch(text,/pull\//);
});
