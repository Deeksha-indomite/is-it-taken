const Rush=(()=>{
  const el=id=>document.getElementById(id);
  const stage=el('stage'),game=el('arcade'),cabinet=el('cabinet');
  const key='isItTaken.progress.v1';
  const questions=Rewards.cases(SAMPLES,SAMPLE_FILES);
  const badge=id=>Rewards.badges.find(b=>b.id===id);
  const pin=id=>Medals.svg(badge(id));
  const icon=id=>'<svg class="icon" aria-hidden="true"><use href="#'+id+'"/></svg>';
  const escape=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  const plural=(n,s)=>n+' '+s+(n===1?'':'s');
  let progress,stored=true,session=null,clock,toastTimer;
  try {progress=Rewards.clean(JSON.parse(localStorage.getItem(key)));}
  catch {progress=Rewards.clean();stored=false;}
  el('rushBanner').querySelector('.insignia').innerHTML=pin('speed');

  function banner(){
    const day=Rewards.dayNumber();
    const ongoing=session&&!session.done;
    const done=progress.daily===day;
    el('dailyTag').textContent=ongoing?'Run in progress':done?'Daily complete':'Daily challenge';
    el('dailyLine').textContent=ongoing?session.answers.length+' of 3 answered. Pick up where you left off.':
      done?progress.solved.length+' of 18 solved. Try a new set of cases.':'Solve 3 GitHub cases in 60 seconds.';
    el('openRush').querySelector('span').textContent=ongoing?'Resume':done?'Play again':'Play now';
    el('badgeCount').textContent=progress.earned.length+'/12';
  }
  function earn(event){
    const gain=Rewards.record(progress,event);
    try {localStorage.setItem(key,JSON.stringify(progress));stored=true;}
    catch {stored=false;}
    banner();
    return gain;
  }
  function celebrate(target) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const colors=['#ffb838','#8ed8ff','#8f84ff','#ff7950','#40caaa'];
    const layer=document.createElement('div');
    layer.className='confetti';
    layer.setAttribute('aria-hidden','true');
    for (let i=0;i<32;i++) {
      const p=document.createElement('i');
      p.style.left=(2+Math.random()*96)+'%';
      p.style.background=colors[i%5];
      p.style.animationDelay=Math.random()*.36+'s';
      layer.append(p);
    }
    target.append(layer);
    setTimeout(()=>layer.remove(),1800);
  }
  function field(type) {
    const gain=earn({type});
    if (!gain.unlocked.length) return;
    const toast=el('unlock');
    (document.querySelector('dialog[open]')||document.body).append(toast);
    clearTimeout(toastTimer);
    toast.innerHTML=pin(gain.unlocked[0])+'<div><b>'+(gain.levelUp?'Level '+Rewards.status(progress).level+' · ':'')+'Badge unlocked · +'+gain.xp+' XP</b><span>'+
      gain.unlocked.map(id=>badge(id).title).join(' + ')+'</span></div>';
    toast.hidden=false;
    toastTimer=setTimeout(()=>{toast.hidden=true;},3200);
  }
  function collection(){
    const s=Rewards.status(progress);
    el('levelName').textContent='Level '+s.level+' · '+s.name;
    el('collectionTitle').textContent=progress.earned.length+' of 12 badges';
    el('xpLabel').textContent=s.xp+' XP · '+(s.next?s.next-s.xp+' XP to level '+(s.level+1):'Top level');
    el('xpFill').style.width=s.percent+'%';
    el('stats').innerHTML='<span><b>'+progress.solved.length+'/18</b> cases solved</span><span><b>'+s.streak+'</b> day streak</span><span><b>'+progress.best+'</b> best timed score</span>';
    el('shelf').replaceChildren();
    for (const [i,b] of Rewards.badges.entries()) {
      if (i===0 || i===6) {
        const heading=document.createElement('h3');
        heading.textContent=i===0?'Case Rush':'Field work';
        el('shelf').append(heading);
      }
      const earned=progress.earned.includes(b.id);
      const card=document.createElement(earned?'a':'div');
      card.className='medal '+(earned?'won':'waiting');
      card.dataset.badge=b.id;
      if (earned) {
        card.href='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(pin(b.id));
        card.download='Is-It-Taken-'+b.id+'.svg';
        card.title='Download '+b.title+' as SVG';
      }
      card.innerHTML='<span class="awardArt">'+pin(b.id)+'</span><div><b>'+b.title+'</b><p>'+
        (earned?'Download SVG':b.how)+'</p></div>'+icon(earned?'download':'lock');
      el('shelf').append(card);
    }
    el('rewardInfo').textContent='Each new case earns 10 XP. Each badge earns 20 XP. Solve a case or repeat any field task daily to keep your streak. '+
      (stored?'Progress stays in this browser.':'Storage unavailable. Progress lasts until reload.');
    el('fromShelf').firstChild.textContent=session&&!session.done?'Resume Case Rush ':'Play Case Rush ';
    cabinet.showModal();
    cabinet.scrollTop=0;
  }
  function heading(text,title,art){
    return '<div class="rushTop"><div class="eyebrow">'+text+'</div><h2>'+title+'</h2><div class="bigPin">'+pin(art)+'</div></div>';
  }
  function show(markup,focus){
    stage.innerHTML=markup;
    game.scrollTop=0;
    if(focus) el(focus).focus({preventScroll:true});
  }
  function lobby(){
    const daily=progress.daily!==Rewards.dayNumber();
    const s=Rewards.status(progress);
    show(heading('Three rounds · Excalidraw','Case Rush','speed')+
      '<div class="gameBody"><h3>Can you crack all three cases?</h3>'+
      '<p>Read the clues, spot overlapping work and pick the best next step. The clock pauses for explanations.</p>'+
      '<div class="statsStrip"><span><b>'+progress.solved.length+'/18</b> solved</span><span><b>'+s.streak+'</b> day streak</span><span><b>'+progress.best+'</b> best score</span></div>'+
      '<div class="choiceRow"><button id="daily" aria-pressed="'+daily+'">Daily set</button><button id="mix" aria-pressed="'+!daily+'">Shuffle</button></div>'+
      '<p id="deckNote"></p>'+
      '<div class="modeRow"><button class="sun" id="sprint">'+icon('play')+'60-second rush</button>'+
      '<button class="outline" id="practice">Untimed practice</button></div>'+
      '<p class="fine">Same XP in either mode. Based on saved data from 26 Dec 2026.</p></div>','sprint');
    let isDaily=daily;
    function select(d) {
      isDaily=d;
      el('daily').setAttribute('aria-pressed',d);
      el('mix').setAttribute('aria-pressed',!d);
      el('deckNote').textContent=d?(daily?'Today’s cases refresh at local midnight.':'Daily set complete. Replay for a better score.'):'New cases come first. Repeat clues still count for your score.';
    }
    select(daily);
    el('daily').onclick=()=>select(true);
    el('mix').onclick=()=>select(false);
    el('sprint').onclick=()=>start(true,isDaily);
    el('practice').onclick=()=>start(false,isDaily);
  }
  function start(timed,isDaily) {
    const previous=session?.cards.map(q=>q.id)||[];
    const cards=Rewards.deck(questions,isDaily?Rewards.dayNumber():null,progress.solved,previous);
    session=Rewards.run(cards,timed,isDaily);
    Object.assign(session,{oldXP:Rewards.status(progress).xp,oldLevel:Rewards.status(progress).level,won:[],phase:'question',oldBest:progress.best});
    banner();
    ask();
  }
  const timeText=ms=>Math.ceil(ms/1000)+'s';
  function updateClock(){
    const r=session;
    if (!r || r.done || r.started===null || !r.timed) return;
    const now=performance.now();
    const ms=Rewards.remaining(r,now);
    el('tickBar').style.width=(ms/600)+'%';
    el('timeLeft').textContent=timeText(ms);
    el('rushHud').classList.toggle('urgent',ms<=10000);
    if (ms<=0) {Rewards.pause(r,now);finish();}
  }
  function ask(){
    clearInterval(clock);
    const r=session;
    r.phase='question';
    const i=r.answers.length,q=r.cards[i];
    const dots=r.cards.map((_,j)=>'<i class="'+(j===i?'current':r.answers[j]?.correct?'solved':j<i?'miss':'')+'"></i>').join('');
    const facts=q.evidence.map(([k,v])=>'<div><b>'+escape(k)+'</b><span>'+escape(v)+'</span></div>').join('');
    const options=q.options.map((v,j)=>'<button class="answer" id="answer'+j+'"><span>'+('ABC'[j])+'</span>'+escape(v)+'</button>').join('');
    show('<div id="rushHud"><div class="hudRow"><b>Case Rush</b><div class="dots">'+dots+'</div><span>'+r.score+' pts</span><b id="timeLeft">'+(r.timed?timeText(r.remaining):'Untimed')+
      '</b><button id="pauseCase" aria-label="Pause run" title="Pause run"><svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="M6 5h4v14H6zm8 0h4v14h-4z" fill="currentColor"/></svg></button></div><div class="clockLine"  '+(r.timed?'':'hidden')+'><div id="tickBar"></div></div></div>'+
      '<div class="gameBody"><div class="eyebrow">Case '+(i+1)+' / 3 · '+q.type+'</div><h2 tabindex="-1" id="prompt">'+escape(q.prompt)+'</h2>'+
      '<div class="evidenceBox">'+facts+'</div><div class="answers">'+options+'</div><div id="feedback"></div>'+
      '<p class="fine" id="roundHelp">Excalidraw · 26 Dec 2026 &nbsp; · &nbsp; Choose A, B or C</p></div>','prompt');
    q.options.forEach((v,j)=>el('answer'+j).onclick=()=>respond(v));
    el('pauseCase').onclick=pause;
    r.started=performance.now();
    updateClock();
    if (r.timed&&!r.done) clock=setInterval(updateClock,100);
  }
  function respond(option){
    const r=session;
    if (!r || r.phase!=='question' || r.started===null) return;
    const q=r.cards[r.answers.length];
    const result=Rewards.answer(r,option,performance.now());
    clearInterval(clock);
    if (!result) {if (r.remaining===0) finish();return;}
    r.phase='feedback';
    el('pauseCase').hidden=true;
    const gain=result.correct?earn({type:'solve',id:q.id}):{xp:0,unlocked:[]};
    r.won.push(...gain.unlocked);
    const last=r.answers.length===3;
    if (last) bank();
    if (r.timed) el('timeLeft').textContent=timeText(r.remaining);
    document.querySelector('#rushHud .hudRow span').textContent=r.score+' pts';
    document.querySelector('.dots .current').className=result.correct?'solved':'miss';
    for (const [i,v] of q.options.entries()) {
      const btn=el('answer'+i);
      btn.disabled=true;
      if (v===q.answer) {btn.classList.add('right');btn.innerHTML+=icon('tick');}
      else if(v===option) btn.classList.add('wrong');
    }
    el('roundHelp').hidden=true;
    const title=result.correct?(r.combo>1?r.combo+' in a row!':'Case solved!')+' +'+result.points+' pts'+(gain.xp?' · +'+gain.xp+' XP':''):'Answer · '+escape(q.answer);
    el('feedback').innerHTML='<div class="why" role="status"><b>'+title+'</b><p>'+escape(q.why)+'</p></div>'+
      '<div class="continue"><span>'+(r.timed?'Clock paused':'Untimed')+'</span><button class="dark" id="nextCase">'+(last?'See results':'Next case')+icon('arrow')+'</button></div>';
    el('nextCase').onclick=last?results:ask;
    el('nextCase').focus({preventScroll:true});
    el('feedback').scrollIntoView({block:'nearest'});
  }
  function bank(){
    const r=session;
    const event=Rewards.finish(r);
    if (!event) return;
    r.bonus=event.bonus;
    r.won.push(...earn(event).unlocked);
  }
  function finish(){clearInterval(clock);bank();results();}
  function results(){
    const r=session;
    const s=Rewards.status(progress),xp=s.xp-r.oldXP;
    r.phase='result';
    const perfect=r.correct===3, record=r.timed&&r.score>r.oldBest;
    const title=perfect?'Case closed!':r.remaining?'Run complete':'Time’s up!';
    const prizes=r.won.map(id=>'<div>'+pin(id)+'<b>'+badge(id).title+'</b></div>').join('');
    const missed=r.cards.filter((q,i)=>!r.answers[i]?.correct);
    show(heading(record?'Personal best':perfect?'Perfect run':'Case Rush',title,perfect?'perfect':'clue')+
      '<div class="gameBody"><div class="statLine"><span><b>'+r.correct+'/3</b> correct</span><span><b>'+r.score+'</b> points</span><span><b>+'+xp+'</b> XP</span></div>'+
      '<p class="resultLevel">'+(s.level>r.oldLevel?'Level up! ':'')+'Level '+s.level+' · '+s.name+(r.bonus?' · +'+r.bonus+' time bonus':'')+'</p>'+
      (prizes?'<h3>Badges unlocked</h3><div class="prizes">'+prizes+'</div>':'<p>'+progress.solved.length+' of 18 cases solved. Each new solution earns 10 XP.</p>')+
      (missed.length?'<details><summary>Review '+plural(missed.length,'missed case')+'</summary>'+missed.map(q=>'<p><b>'+escape(q.prompt)+'</b><br>'+escape(q.why)+'</p>').join('')+'</details>':'')+
      '<div class="modeRow"><button id="again" class="sun">Play again</button><button id="viewBadges" class="outline">View badges</button></div></div>','again');
    if (prizes||perfect) celebrate(game);
    el('again').onclick=lobby;
    el('viewBadges').onclick=()=>{game.close();collection();};
    banner();
  }
  function pause(){
    clearInterval(clock);
    if (!session || session.done || session.started===null) return;
    Rewards.pause(session,performance.now());
    if (session.remaining<=0) {finish();return;}
    session.phase='paused';
    show(heading('Case Rush','Run paused','watch')+'<div class="gameBody"><p>'+session.answers.length+' of 3 answered · '+
      (session.timed?timeText(session.remaining)+' left':'Untimed practice')+'</p><div class="modeRow"><button id="resume" class="sun">Resume</button>'+
      '<button class="outline" id="leave">End run</button></div></div>','resume');
    el('resume').onclick=ask;
    el('leave').onclick=()=>{session=null;banner();lobby();};
  }
  function open(){
    game.showModal();
    if(!session || session.done) lobby();
    else if (session.phase==='paused') el('resume')?.focus();
    else if(session.phase==='feedback') el('nextCase')?.focus();
  }
  el('openRush').onclick=open;
  el('collection').onclick=collection;
  el('fromShelf').onclick=()=>{cabinet.close();open();};
  el('closeRush').onclick=()=>game.close();
  game.addEventListener('close',()=>{pause();banner();});
  game.addEventListener('keydown',e=>{
    if (e.repeat || e.altKey || e.metaKey || e.ctrlKey || session?.phase!=='question') return;
    const i=['a','b','c'].indexOf(e.key.toLowerCase());
    if (i>=0) {e.preventDefault();el('answer'+i).click();}
  });
  document.addEventListener('visibilitychange',()=>{
    if (document.hidden && game.open) pause();
    if (!document.hidden) banner();
  });
  banner();
  return {field};
})();
