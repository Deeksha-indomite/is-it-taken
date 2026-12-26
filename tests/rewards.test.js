const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const R=require('../rewards.js');
const {samples,files}=vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,'../example.js'),'utf8')+
  ';({samples:SAMPLES,files:SAMPLE_FILES})');
const cases=R.cases(samples,files);
const seed=R.dayNumber(new Date(2026,11,26));
const round=(timed=true)=>R.run(R.deck(cases,seed),timed,true);
function guess(run,correct,elapsed=2500) {
  const q=run.cards[run.answers.length];
  run.started=300;
  return R.answer(run,correct?q.answer:q.others[0],300+elapsed);
}
test('each daily deck has three unique clue types, cycles through 18 cases and stays stable for a day',()=>{
  const seen=new Set();
  for(let d=seed;d<seed+6;d++){
    const deck=R.deck(cases,d);
    assert.deepEqual(deck,R.deck(cases,d));
    assert.deepEqual(deck.map(c=>c.type),['Triage','File map','Judgment']);
    for (const c of deck) {
      seen.add(c.id);
      assert.ok(c.options.includes(c.answer));
      assert.equal(new Set(c.options).size,3);
    }
  }
  assert.equal(seen.size,18);
});
test('shuffle prioritizes unsolved cases and avoids the last set',()=>{
  const ids=R.deck(cases,null,[0,6,12],[1,7,13],()=>0).map(c=>c.id);
  assert.deepEqual(ids,[2,8,14]);
});
test('paused and untimed play do not consume thinking time',()=>{
  const run=round();
  run.started=100;
  R.pause(run,3100);
  assert.equal(R.remaining(run,90000),57000);
  assert.equal(R.answer(run,run.cards[0].answer,99999),null);
  const casual=round(false);
  guess(casual,true,999999);
  assert.equal(casual.remaining,60000);
});
test('a timed-out answer earns no points and each run ends only once',()=>{
  const run=round();
  assert.equal(guess(run,true,60000),null);
  assert.deepEqual(run.answers,[]);
  assert.equal(R.finish(run).score,0);
  assert.equal(R.finish(run),null);
});
test('a perfect timed run earns consecutive bonuses and a time bonus',()=>{
  const run=round(),p=R.clean();
  for(const pts of [100,125,150]) assert.equal(guess(run,true).points,pts);
  const end=R.finish(run);
  assert.equal(end.bonus,52);
  assert.equal(end.score,427);
  assert.deepEqual(R.record(p,end,seed).unlocked,['perfect','speed']);
  assert.equal(p.best,427);
  assert.equal(p.daily,seed);
});
test('a miss breaks the combo and no speed bonus is given',()=>{
  const run=round();
  guess(run,true);guess(run,false);
  assert.equal(guess(run,true).points,100);
  assert.equal(R.finish(run).score,200);
});
test('practice gives learning credit without setting a timed record',()=>{
  const p=R.clean(),run=round(false);
  for (let n=0;n<3;n++) R.record(p,{type:'solve',id:guess(run,true).id},seed);
  const result=R.finish(run);
  assert.equal(result.bonus,0);
  R.record(p,result,seed);
  assert.equal(p.best,0);
  assert.deepEqual(p.earned,['clue','perfect']);
  assert.equal(R.status(p,seed).xp,70);
});
test('replays and repeated saves do not manufacture XP',()=>{
  const p=R.clean();
  for (let n=0;n<4;n++) {
    R.record(p,{type:'solve',id:5},seed);
    R.record(p,{type:'save'},seed);
  }
  assert.equal(R.status(p,seed).xp,50);
  assert.equal(p.streak,1);
  assert.deepEqual(R.clean(JSON.parse(JSON.stringify(p))),p);
});
test('streak counts distinct consecutive local days and does not remove badges on a break',()=>{
  const p=R.clean();
  for (let n=0;n<3;n++) R.record(p,{type:'map'},seed+n);
  assert.equal(p.streak,3);
  assert.ok(p.earned.includes('streak'));
  assert.equal(R.status(p,seed+4).streak,0);
  R.record(p,{type:'map'},seed+4);
  assert.equal(p.streak,1);
  assert.ok(p.earned.includes('streak'));
});
test('all six ranks are reachable and malformed saved values are ignored',()=>{
  const p=R.clean({solved:[null,82,'2'],earned:['fake'],best:-1});
  assert.deepEqual(p,R.clean());
  const ranks=new Set([1]);
  for (const c of cases) {
    R.record(p,{type:'solve',id:c.id},seed);
    ranks.add(R.status(p,seed).level);
  }
  for (let i=0;i<3;i++) guessForDay(seed+i);
  function guessForDay(d) {
    const run=round();
    guess(run,true);guess(run,true);guess(run,true);
    R.record(p,R.finish(run),d);
    for (const b of R.badges.slice(6)) R.record(p,{type:b.id},d);
    ranks.add(R.status(p,d).level);
  }
  assert.equal(p.earned.length,12);
  assert.equal(R.status(p,seed+2).xp,420);
  assert.equal(ranks.size,6);
});
