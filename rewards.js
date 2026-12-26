// Practice cases use the bundled GitHub snapshot. No clock or network is needed to build them.
const Rewards = (() => {
  const badges = [
    ['clue','First clue','Solve your first case.','lens','#ffbe43'],
    ['perfect','Hat trick','Solve all three cases in one run.','star','#a293ff'],
    ['speed','Lightning','Ace a timed run with 30 seconds left.','bolt','#ff8650'],
    ['nine','Sharp eye','Solve nine different cases.','eye','#51cbbb'],
    ['all','Case closed','Solve all 18 cases.','cup','#ffd04e'],
    ['streak','On fire','Keep a three-day streak.','flame','#ff8668'],
    ['save','Trail marker','Save an issue to your shortlist.','flag','#85afff'],
    ['scout','Pathfinder','Open a result in Repo scout.','compass','#67d8b1'],
    ['map','Pattern finder','Select two or more PRs and show their file map.','tiles','#9e96ff'],
    ['notes','Field notes','Download a plan with your own notes.','pencil','#ffbb60'],
    ['live','Live wire','Check a public open issue on GitHub.','radio','#72d4f5'],
    ['watch','Night watch','Recheck an issue from Saved.','moon','#c79dff']
  ].map(([id,title,how,icon,color])=>({id,title,how,icon,color}));
  const levels=[[0,'Rookie'],[40,'Scout'],[100,'Sleuth'],[200,'Detective'],[300,'Chief detective'],[420,'Legend']];
  const ids = new Set(badges.map(b=>b.id));
  const clueIds = new Set(Array.from({length:18},(_,i)=>i));
  const fieldIds = new Set(['save','scout','map','notes','live','watch']);
  const nonnegative = value=>Number.isSafeInteger(value) && value>=0 ? value : 0;
  const dayNumber=(d=new Date())=>Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000);
  function clean(raw={}) {
    const unique=(items,valid)=>Array.isArray(items)?[...new Set(items.filter(x=>valid.has(x)))]:[];
    return {earned:unique(raw?.earned,ids), solved:unique(raw?.solved,clueIds),
      lastDay:nonnegative(raw?.lastDay), streak:nonnegative(raw?.streak),
      best:Math.min(435,nonnegative(raw?.best)), daily:nonnegative(raw?.daily)};
  }
  function status(p,day=dayNumber()) {
    const xp=p.earned.length*20+p.solved.length*10;
    const step=levels.filter(([threshold])=>xp>=threshold).length-1;
    const [base,name]=levels[step], next=levels[step+1]?.[0];
    return {xp,level:step+1,name,streak:day-p.lastDay>1?0:p.streak,
      percent:next?Math.floor(100*(xp-base)/(next-base)):100,next};
  }
  function record(p,event,day=dayNumber()) {
    const before=status(p,day);
    const unlocked=[];
    const award=id=>{
      if (!p.earned.includes(id)) {p.earned.push(id);unlocked.push(id);}
    };
    let activity=false;
    if (fieldIds.has(event.type)) {award(event.type);activity=true;}
    if (event.type==='solve' && clueIds.has(event.id)) {
      activity=true;
      if (!p.solved.includes(event.id)) p.solved.push(event.id);
      award('clue');
      if (p.solved.length>=9) award('nine');
      if (p.solved.length===clueIds.size) award('all');
    }
    if (event.type==='finish') {
      if (event.correct===3) {
        award('perfect');
        if (event.timed && event.remaining>=30000) award('speed');
      }
      if (event.timed) p.best=Math.max(p.best,nonnegative(event.score));
      if (event.isDaily && event.answered===3) p.daily=day;
    }
    if (activity && day>p.lastDay) {
      p.streak=day===p.lastDay+1?p.streak+1:1;
      p.lastDay=day;
      if (p.streak>=3) award('streak');
    }
    const after=status(p,day);
    return {unlocked,xp:after.xp-before.xp,levelUp:after.level>before.level};
  }

  function cases(samples,files) {
    const cards=Object.values(samples).flat();
    const issue=n=>cards.find(x=>x.number===n);
    const facts=n=>{const r=issue(n);return ['#'+n,r.prs.length+' open PR'+(r.prs.length===1?'':'s')+' · '+r.interest.length+' interested'];};
    const questions=[];
    function add(type,prompt,evidence,answer,others,why) {
      questions.push({id:questions.length,type,prompt,evidence,answer,others,why});
    }
    const triage=(...args)=>add('Triage',...args);
    triage('Which thread has the fewest signs of work?', [facts(9880),facts(345),facts(1423)],
      '#345',['#1423','#9880'],'#345 has no open PR references or recent interest. Read the full thread before starting.');
    triage('You want to help test fixes. Which issue has the most PRs to explore?', [facts(1007),facts(9276),facts(9297)],
      '#9276',['#1007','#9297'],'The Help menu issue has 14 open PR references. Inspect their scope before selecting a fix.');
    triage('Which issue has no open PRs but someone interested?', [facts(12992),facts(13087),facts(345)],
      '#13087',['#345','#12992'],'A comment can signal interest even before a PR appears. Ask whether help is welcome.');
    triage('Where can you review one open PR with no recent interest?', [facts(1007),facts(13172),facts(10502)],
      '#13172',['#10502','#1007'],'#13172 has one PR reference and no detected expressions of interest.');
    triage('Which issue has both recent interest and an open PR?', [facts(1423),facts(10502),facts(9297)],
      '#9297',['#10502','#1423'],'Both signals appear on #9297. Check the discussion and existing fixes together.');
    triage('Which issue drew interest from the most people in the last 30 days?', [facts(9503),facts(9656),facts(9276)],
      '#9276',['#9503','#9656'],'Two people expressed interest on #9276. Interest alone does not confirm an assignment.');
    const paths=n=>files.find(f=>f.number===n).files;
    const summary=n=>['#'+n,paths(n).map(f=>f.filename.split('/').pop()).join('  ·  ')];
    const changed=(n,file)=>paths(n).find(f=>f.filename.endsWith('/'+file));
    const delta=(n,file)=>{const f=changed(n,file);return ['#'+n,'+'+f.additions+' added · −'+f.deletions+' removed'];};
    const maps=(...args)=>add('File map',...args);
    maps('Which PR touches the Help dialog?', [summary(12839),summary(12388),summary(12919)],
      '#12388',['#12839','#12919'],'#12388 edits both the Help dialog component and its stylesheet.');
    maps('Which pair shares both file paths?', [summary(12919),summary(12388),summary(12839)],
      '#12919 and #12839',['#12388 and #12839','#12919 and #12388'],'The two search PRs both change the action and the search tests.');
    maps('Which PR adds the most lines to HelpDialog.tsx?', [12505,12465,12388].map(n=>delta(n,'HelpDialog.tsx')),
      '#12505',['#12465','#12388'],'#12505 adds 113 lines. A larger change is worth examining, but size alone says little about quality.');
    maps('Which PR removes the fewest lines from HelpDialog.scss?', [12465,12388,12505].map(n=>delta(n,'HelpDialog.scss')),
      '#12388',['#12465','#12505'],'#12388 removes zero lines from this stylesheet.');
    maps('Which search PR adds more test lines?', [12919,12839].map(n=>delta(n,'search.test.tsx')),
      '#12839',['#12919','They add the same number'],'#12839 adds 33 lines against 13 for #12919. Read the assertions to judge coverage.');
    maps('How many distinct paths are in these three PRs?', [summary(12388),summary(12919),summary(12839)],
      '4 paths',['6 paths','3 paths'],'The two search PRs repeat the same two paths. The Help dialog PR adds two more.');
    const choice=(...args)=>add('Judgment',...args);
    choice('An issue is unassigned. What should you do first?', [facts(9276),['Label','good first issue']],
      'Review the linked PRs',['Start a new fix immediately','Assume the issue is closed'],'An unassigned issue can have active fixes. Look at the PRs before choosing a task.');
    choice('Two patches edit the same path. What can you conclude?', [summary(12919),summary(12839)],
      'They touch the same files',['They must conflict','They fix exactly the same bug'],'File overlap suggests where to compare diffs. It cannot prove a conflict or duplicate fix.');
    choice('A timeline stops loading. What is the safest next step?', [['Timeline','Incomplete'],['PRs seen','0 so far']],
      'Read the full thread on GitHub',['Treat the issue as available','Start another PR immediately'],'A partial scan can miss active work. Check the original thread before deciding.');
    choice('A volunteer asks to help. What does the comment tell you?', [['Comment','“Can I work on this?”'],['Assignees','None']],
      'Someone expressed interest',['The issue is assigned','A fix was merged'],'An expression of interest is a reason to coordinate. A maintainer may still need to confirm ownership.');
    choice('Which pair tests one fix from each group?', [['Search action','#12919 · #12839'],['Help dialog','#12505 · #12465']],
      '#12839 and #12505',['#12919 and #12839','#12505 and #12465'],'One PR per group gives you a way to compare two different sets of changes.');
    choice('What makes a comparison of these fixes useful?', [['Issue','#9276 · Ctrl + F in Help'],['Versions','Current build and two fixes']],
      'Repeat the same steps on each',['Judge by the longest diff','Test only the newest PR'],'Record the baseline, then compare the same shortcut and focus behavior on each version.');
    return questions;
  }

  function deck(all,day,solved=[],previous=[],random=Math.random) {
    const daily=day!==null;
    let n=day;
    const rng=()=>{if(!daily)return random();n=(Math.imul(1664525,n)+1013904223)>>>0;return n/4294967296;};
    return [0,1,2].map((group)=>{
      const pool=all.slice(group*6,group*6+6);
      let q;
      if (daily) q=pool[(day*(group===1?5:1)+group*2)%6];
      else {
        const other=pool.filter(x=>!previous.includes(x.id));
        const fresh=other.filter(x=>!solved.includes(x.id));
        const pick=fresh.length?fresh:other.length?other:pool;
        q=pick[Math.floor(rng()*pick.length)];
      }
      const options=[q.answer,...q.others];
      for(let i=options.length-1;i>0;i--) {
        const j=Math.floor(rng()*(i+1));
        [options[i],options[j]]=[options[j],options[i]];
      }
      return {...q,options};
    });
  }

  function run(cards,timed,isDaily) {
    return {cards,timed,isDaily,remaining:60000,started:null,answers:[],combo:0,correct:0,score:0,done:false};
  }
  function remaining(r,now) {
    return r.timed && r.started!==null ? Math.max(0,r.remaining-(now-r.started)) : r.remaining;
  }
  function pause(r,now) {r.remaining=remaining(r,now);r.started=null;}
  function answer(r,option,now) {
    const question=r.cards[r.answers.length];
    if (!question || r.done || r.started===null || !question.options.includes(option)) return null;
    pause(r,now);
    if (!r.remaining) return null;
    const correct=option===question.answer;
    r.combo=correct?r.combo+1:0;
    const points=correct?100+(r.combo-1)*25:0;
    r.correct+=Number(correct);
    r.score+=points;
    const result={id:question.id,option,correct,points};
    r.answers.push(result);
    return result;
  }
  function finish(r) {
    if (r.done || (r.remaining>0 && r.answers.length<r.cards.length)) return null;
    r.done=true;
    const bonus=r.timed && r.correct===r.cards.length?Math.floor(r.remaining/1000):0;
    r.score+=bonus;
    return {type:'finish',timed:r.timed,correct:r.correct,answered:r.answers.length,score:r.score,remaining:r.remaining,bonus,isDaily:r.isDaily};
  }
  return {badges,dayNumber,clean,status,record,cases,deck,run,remaining,pause,answer,finish};
})();
if (typeof module!=='undefined') module.exports=Rewards;
