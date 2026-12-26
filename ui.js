(() => {
  const el = id => document.getElementById(id);
  const make = (tag, text, name) => {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (name) node.className = name;
    return node;
  };
  const icon = id => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('class','icon');
    svg.setAttribute('aria-hidden','true');
    const use = document.createElementNS(svg.namespaceURI,'use');
    use.setAttribute('href','#' + id);
    svg.append(use);
    return svg;
  };
  const date = time => new Date(time).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
  const inputs = {prs:['Pull requests','PRs','pr'], interest:['Recent interest','Interest','chat'], assignees:['Assignees','Assignees','person']};
  let report, tab, example, expanded, mode='single', job, fileJob, fileData, allFiles=false;
  let scan, goal='code', pinStorage=true;
  const pins=new Map(), drafts=new Map(), choicesByIssue=new Map();
  const storageKey='isItTaken.saved.v2';
  const urlKey=r=>r.url.toLowerCase();
  const key=r=>(example?'demo:':'live:')+urlKey(r);
  function link(href,text,cls) {
    const a=make('a',text,cls);
    a.href=href; a.target='_blank'; a.rel='noopener';
    return a;
  }
  const pullUrl=n=>'https://github.com/'+report.repo+'/pull/'+n;
  function note(text) { el('live').textContent=text; }
  function showError(err) { el('error').textContent=err.message; el('error').hidden=false; }
  async function copy(button,text) {
    const label=button.querySelector('span');
    if (!label.dataset.normal) label.dataset.normal=label.textContent;
    try {
      await navigator.clipboard.writeText(text);
      label.textContent='Copied!';
      note('Copied to clipboard.');
      clearTimeout(button.timer);
      button.timer=setTimeout(()=>label.textContent=label.dataset.normal,1800);
    } catch { window.prompt('Copy this text',text); }
  }

  function evidence() {
    for (const button of el('tabs').children) button.setAttribute('aria-pressed',button.dataset.key === tab);
    const list = el('evidence');
    list.replaceChildren();
    list.hidden=tab==='files';
    el('fileMap').hidden=tab!=='files';
    el('expand').hidden=true;
    if (tab==='files') { drawMap(); return; }
    const items = report[tab];
    if (!items.length) {
      const none = {prs:'No open pull request references found in the timeline checked.',
        interest:'No comments matching the interest phrases in the past 30 days of activity checked.',
        assignees:'GitHub lists no assignee for this issue. Check PRs and comments too.'};
      list.append(make('p',none[tab],'empty'));
    }
    for (const item of items.slice(0,expanded ? items.length : 3)) {
      const row = make('a',undefined,'row');
      row.target = '_blank';
      row.rel = 'noopener';
      row.append(icon(inputs[tab][2]));
      if (tab === 'prs') {
        row.href = 'https://github.com/' + report.repo + '/pull/' + item.number;
        row.append(make('span','#' + item.number,'num'),make('span',(item.draft ? 'Draft · ' : '') + item.title,'subject'),
          make('span',item.fix ? 'Fix keyword' : 'Reference','tag'));
      } else if (tab === 'interest') {
        row.href = report.url + (item.id ? '#issuecomment-' + item.id : '');
        row.append(make('span',item.kind,'subject'),make('span',date(item.time),'num'));
      } else {
        row.href = 'https://github.com/' + encodeURIComponent(item);
        row.append(make('span','@' + item,'subject'));
      }
      row.append(icon('out'));
      list.append(row);
    }
    el('expand').hidden = items.length <= 3;
    el('expand').textContent = expanded ? 'Show fewer ↑' : 'Show all ' + items.length + ' ↓';
  }

  function render(data, demo) {
    report = data;
    example = demo;
    expanded = false;
    fileJob?.abort();
    fileJob=null;
    fileData = demo && data === EXAMPLE ? IssueCheck.overlap(SAMPLE_FILES) : null;
    allFiles=false;
    el('mapStatus').textContent='';
    el('compare').disabled=false;
    el('choose').disabled=false;
    el('plan').hidden=data.state!=='open';
    el('plan').querySelector('span').textContent=data.prs.length ? 'Build test plan' : 'Plan contribution';
    syncPin();
    const before=pins.get(urlKey(data));
    el('difference').hidden=!before || demo;
    if (before && !demo) {
      const delta=IssueCheck.differences(before,data);
      el('difference').textContent='Since saving on '+date(before.now)+' · '+(delta.join(' · ') || 'No changes detected in the tracked counts.');
    }
    el('copySummary').querySelector('span').textContent = 'Copy summary';
    const [state,advice,reason] = IssueCheck.verdict(data);
    el('error').hidden = true;
    el('report').hidden = false;
    const closed = data.state !== 'open';
    el('details').hidden = closed;
    el('source').href = data.url;
    el('source').replaceChildren(make('span',closed ? 'Closed' : 'Open',closed ? 'badge closed' : 'badge'),
      make('span',data.repo + ' #' + data.number),icon('out'));
    el('date').textContent = (demo ? 'Example · ' : 'Checked · ') + date(data.now);
    el('title').textContent = data.title;
    el('labels').replaceChildren(...data.labels.slice(0,3).map(t => make('span',t,'label')));
    if (data.labels.length > 3) el('labels').append(make('span','+' + (data.labels.length-3),'label'));
    el('recommendation').className = state;
    el('statusIcon').replaceChildren(icon(({busy:'pr',ask:'warn',closed:'info',clear:'search'})[state]));
    el('advice').textContent = advice;
    el('reason').textContent = reason;
    const alerts = [];
    if (data.partial) alerts.push('Incomplete timeline. Only the available activity is shown.');
    if (!closed && data.locked && !reason.includes('locked')) alerts.push('Discussion is locked.');
    el('warning').hidden = !alerts.length;
    el('warning').textContent = alerts.join(' ');
    const tabs = el('tabs');
    tabs.replaceChildren();
    tab = data.prs.length ? 'prs' : data.assignees.length ? 'assignees' : data.interest.length ? 'interest' : 'prs';
    if (fileData) tab='files';
    const enabled = data.prs.length ? {files:['File map','Map','grid'],...inputs} : inputs;
    for (const [key,[label,short]] of Object.entries(enabled)) {
      const button = make('button');
      button.dataset.key = key;
      button.append(make('span',label,'full'),make('span',short,'short'));
      if (key==='files') button.prepend(icon('grid'));
      else button.append(make('span',data[key].length,'count'));
      button.addEventListener('click',() => {tab = key; expanded = false; evidence();});
      tabs.append(button);
    }
    if (!closed) evidence();
    el('report').hidden=mode!=='single';
    el('scope').textContent = closed ? 'This issue is no longer open.' : 'Same-repo PRs · Interest from the last 30 days';
    el('next').href = 'https://github.com/' + data.repo + '/issues?q=' + encodeURIComponent('is:open is:issue no:assignee -linked:pr label:"good first issue"');
    el('live').textContent = (demo ? 'Example. ' : '') + data.title + '. ' + advice + '. ' + reason;
  }

  function drawMap() {
    const table=el('matrix');
    table.replaceChildren();
    el('moreFiles').hidden=true;
    el('mapLoad').hidden=!!fileData;
    const offline=example && report!==EXAMPLE;
    el('choose').hidden=offline;
    if (!fileData) {
      const n=Math.min(5,report.prs.length);
      el('mapName').textContent=offline ? 'File data is available live' : 'Which files do these PRs touch?';
      el('mapNote').textContent=offline ? 'Refresh the issue to load its files. The main #9276 example includes an offline map.' :
        'Inspect up to 100 files per PR. Each selected PR uses one GitHub request.';
      el('compare').textContent=offline ? 'Check live issue' : n===1?'Show changed files':'Compare first '+n+' PRs';
      return;
    }
    const {rows,shared,columns,groups,partial}=fileData;
    const n=columns.length;
    el('mapName').textContent=n>1 ? shared+' shared '+(shared===1?'file':'files')+' across '+n+' PRs' :
      rows.length+' changed '+(rows.length===1?'file':'files')+' in #'+columns[0].number;
    el('mapNote').textContent=(partial ? 'Partial map. First 100 files per PR. ' : '') +
      (n>1 ? 'Colors group PRs by shared paths. Cells show lines added and removed.' : 'Open a cell to inspect the diff on GitHub.');
    if (!rows.length) { table.append(make('p','No changed files returned.','empty')); return; }
    const grid=make('table',undefined,'mapTable');
    grid.setAttribute('aria-label','Changed files by pull request. Values show added and deleted lines.');
    grid.style.setProperty('--columns',n);
    const head=grid.createTHead().insertRow();
    const left=make('th','Changed file');
    left.scope='col'; head.append(left);
    for (const c of columns) {
      const group=groups.findIndex(g=>g.includes(c.number));
      const col=make('th',undefined,'g'+group);
      col.scope='col';
      const a=link(pullUrl(c.number)+'/files','#'+c.number);
      a.title=report.prs.find(p=>p.number===c.number).title;
      if (groups.length>1) a.prepend(make('span',String.fromCharCode(65+group),'letter'));
      col.append(a); head.append(col);
    }
    const body=grid.createTBody();
    const limit=Math.min(10,Math.max(5,shared));
    const sorted=[...rows.filter(r=>r.hits.size>1), ...rows.filter(r=>r.hits.size===1)];
    for (const row of sorted.slice(0,allFiles?rows.length:limit)) {
      const tr=body.insertRow();
      const path=make('th'), toggle=make('button',row.path.split('/').pop(),'path');
      path.scope='row';
      toggle.title=row.path;
      toggle.setAttribute('aria-label','Toggle full path for '+row.path);
      toggle.setAttribute('aria-expanded','false');
      toggle.onclick=()=>{
        const full=toggle.getAttribute('aria-expanded')==='true';
        toggle.textContent=full ? row.path.split('/').pop() : row.path;
        toggle.setAttribute('aria-expanded',!full);
      };
      path.append(toggle); tr.append(path);
      for (const c of columns) {
        const td=tr.insertCell(), file=row.hits.get(c.number);
        if (!file) {td.append(make('span','–','absent'));continue;}
        const a=link(pullUrl(c.number)+'/files',undefined,'cell g'+row.group);
        a.title='#'+c.number+' · '+row.path+' · +'+file.additions+' −'+file.deletions;
        a.setAttribute('aria-label',a.title);
        a.append(make('span','+'+file.additions),make('span','−'+file.deletions));
        td.append(a);
      }
    }
    table.append(grid);
    el('moreFiles').hidden=rows.length<=limit;
    el('moreFiles').textContent=allFiles?'Show fewer ↑':'Show all '+rows.length+' files ↓';
  }
  async function compare(ids) {
    fileJob?.abort();
    const controller=fileJob=new AbortController();
    el('choose').disabled=el('compare').disabled=true;
    el('mapStatus').textContent='';
    try {
      const columns=example ? SAMPLE_FILES.filter(c=>ids.includes(c.number)) :
        await IssueCheck.changes(report,ids,{signal:controller.signal,
          progress:(i,n)=>el('mapStatus').textContent='Reading files for PR '+i+' of '+n+'…'});
      if (controller.signal.aborted) return;
      fileData=IssueCheck.overlap(columns);
      if (columns.length>=2 && !fileData.partial) Rush.field('map');
      allFiles=false;
      el('mapStatus').textContent='';
      drawMap();
    } catch(e) {
      if (!controller.signal.aborted) el('mapStatus').textContent=e.message + (fileData ? ' Showing the previous selection.' : '');
    } finally {
      if (!controller.signal.aborted) {
        el('choose').disabled=el('compare').disabled=false;
        fileJob=null;
      }
    }
  }
  el('moreFiles').onclick=()=>{allFiles=!allFiles;drawMap();if(!allFiles) el('fileMap').scrollIntoView({block:'nearest'});};
  el('compare').onclick=()=>{
    if (example && report!==EXAMPLE) {el('issue').value=report.url;el('checker').requestSubmit();return;}
    compare(report.prs.slice(0,5).map(p=>p.number));
  };
  el('choose').onclick=()=>{
    const ids=(fileData?.columns || report.prs.slice(0,5)).map(p=>p.number);
    const area=el('choices');
    area.replaceChildren();
    el('pickNote').textContent=example?'Five PRs are included in this offline map. Check the live issue to choose others.' :
      'Choose one to five PRs. GitHub receives one read request for each selection.';
    const update=()=>{
      const count=area.querySelectorAll('input:checked').length;
      el('selected').textContent=count+' of 5 selected';
      el('apply').disabled=count===0;
      for (const box of area.querySelectorAll('input')) box.disabled=count===5&&!box.checked;
    };
    for (const pr of report.prs) {
      if (example && !SAMPLE_FILES.some(c=>c.number===pr.number)) continue;
      const label=make('label'),box=make('input');
      box.type='checkbox';box.checked=ids.includes(pr.number);box.value=pr.number;box.onchange=update;
      label.append(box,make('span','#'+pr.number+' · '+pr.title));area.append(label);
    }
    update();
    el('pick').showModal();
  };
  el('apply').onclick=()=>{
    const ids=Array.from(el('choices').querySelectorAll('input:checked'),b=>Number(b.value));
    el('pick').close();
    compare(ids);
  };
  // Keep one local comparison baseline per issue. Refreshes never overwrite it.
  function loadPins() {
    try {
      const data=JSON.parse(localStorage.getItem(storageKey)||'[]');
      for (const item of data) {
        if (typeof item.title==='string' && Array.isArray(item.prs) && Array.isArray(item.assignees)
          && IssueCheck.parse(item.url).url===item.url) pins.set(urlKey(item),item);
      }
    } catch { pinStorage=false; }
  }
  function syncPin() {
    const exists=pins.has(urlKey(report));
    el('pin').setAttribute('aria-pressed',exists);
    el('pin').querySelector('span').textContent=exists?'Saved':'Save';
    el('total').textContent=pins.size;
  }
  function storePins() {
    try { localStorage.setItem(storageKey,JSON.stringify([...pins.values()])); }
    catch { pinStorage=false; }
    syncPin();
    note(pinStorage?'Saved list updated.':'Saved in this tab only. Browser storage unavailable.');
  }
  el('pin').onclick=()=>{
    const id=urlKey(report);
    if (pins.has(id)) pins.delete(id);
    else {pins.set(id,IssueCheck.snapshot(report,example)); Rush.field('save');}
    storePins();
    el('difference').hidden=true;
  };
  function drawPins() {
    const list=el('pins');
    list.replaceChildren();
    el('storage').textContent=(pinStorage?'Saved in this browser. ':'Saved for this tab only. ')+'Recheck to compare against your saved snapshot.';
    if (!pins.size) list.append(make('p','No saved issues yet. Open an issue and choose Save to track changes.','empty'));
    for (const [id,pin] of [...pins.entries()].reverse()) {
      const row=make('div',undefined,'candidate savedRow');
      const meta=make('div');
      const ref=IssueCheck.parse(pin.url);
      meta.append(link(pin.url,pin.title,'pinLink'),make('p',ref.repo+' #'+ref.number+' · '+
        (pin.example?'Example · ':'')+date(pin.now)+' · '+(pin.state==='closed'?'Closed':pin.prs.length+' PRs'+(pin.partial?' (partial)':''))));
      const actions=make('div',undefined,'actions');
      const remove=make('button','Remove','plain'), refresh=make('button','Recheck','smallBtn');
      remove.onclick=()=>{pins.delete(id);storePins();drawPins();el('difference').hidden=true;};
      refresh.onclick=()=>{switchTo('single');el('issue').value=pin.url;el('checker').requestSubmit();};
      actions.append(remove,refresh);row.append(meta,actions);list.append(row);
    }
  }

  function drawScout() {
    el('board').hidden=mode!=='multi'||!scan;
    if (!scan) return;
    el('repoName').textContent=scan.repo;
    el('scanInfo').textContent=(scan.example?'Example · ':'Checked · ')+date(scan.now)+' · '+(scan.label||'Any label');
    el('allIssues').href='https://github.com/'+scan.repo+'/issues?q='+encodeURIComponent('is:open is:issue no:assignee'+(scan.label?' label:"'+scan.label+'"':''));
    for (const id of ['code','test']) el(id).setAttribute('aria-pressed',goal===id);
    el('orderNote').textContent=goal==='code'?'Quieter threads first. Check for unlinked work before coding.':
      'Most open PR references first. Look for fixes you could help verify.';
    const list=el('candidates');
    list.replaceChildren();
    if (!scan.results.length) list.append(make('p','No eligible issues in this sample. Try another label or browse the full list on GitHub.','empty'));
    for (const r of IssueCheck.ranked(scan.results,goal)) {
      const row=make('button',undefined,'candidate');
      const text=make('span',undefined,'candidateText');
      text.append(make('strong',r.title),make('span','#'+r.number+' · '+r.prs.length+' open PR'+(r.prs.length===1?'':'s')+' · '+r.interest.length+' interested'));
      const status=r.partial?['ask','Partial data']:r.prs.length?['busy',goal==='test'?'Review PRs':'Work linked']:
        r.interest.length?['ask','Ask first']:['clear','Worth exploring'];
      row.append(text,make('span',status[1],'indicator '+status[0]),icon('arrow'));
      row.onclick=()=>{
        switchTo('single');el('issue').value=r.url;render(r,scan.example);
        if (!r.partial) Rush.field('scout');
        el('source').focus({preventScroll:true});el('report').scrollIntoView({block:'nearest'});
      };
      list.append(row);
    }
  }
  function exampleScan() {
    const label=el('label').value;
    scan={repo:EXAMPLE.repo,label,example:true,now:EXAMPLE.now,results:SAMPLES[label]};
    drawScout();
  }
  el('label').onchange=()=>{
    cancel();
    if (scan?.example && el('issue').value===scan.repo) exampleScan();
    else {scan=null;drawScout();}
  };
  for (const id of ['code','test']) el(id).onclick=()=>{goal=id;drawScout();};

  function cancel() {
    job?.abort();
    job=null;
    el('processing').hidden=el('error').hidden=true;
    el('run').disabled=false;
    el('report').hidden=mode!=='single'||!report;
    el('board').hidden=mode!=='multi'||!scan;
  }
  function switchTo(next) {
    cancel();
    fileJob?.abort();fileJob=null;
    el('choose').disabled=el('compare').disabled=false;el('mapStatus').textContent='';
    mode=next;
    const multi=mode==='multi',saved=mode==='saved';
    for (const id of ['single','multi','saved']) el(id).setAttribute('aria-pressed',mode===id);
    document.querySelector('.hero').hidden=saved;
    el('watchlist').hidden=!saved;
    el('rushBanner').hidden=mode!=='single';
    el('report').hidden=mode!=='single'||!report;
    el('board').hidden=!multi;
    if (saved) {drawPins();return;}
    el('lead').textContent=multi?'Find your next ':'Check before you ';
    el('word').textContent=multi?'issue.':'code.';
    el('subtitle').textContent=multi?'Compare unassigned issues in a public GitHub repository.':'Check for existing fixes and see where pull requests overlap.';
    el('issue').placeholder=multi?'owner/repo':'Paste a GitHub issue link';
    el('issue').setAttribute('aria-label',multi?'Public GitHub repository or owner/repo':'Public GitHub issue link or owner/repo#number');
    el('run').querySelector('span').textContent=multi?'Scan repo':'Check issue';
    el('privacy').hidden=multi;
    el('filter').hidden=!multi;
    if (multi) {
      if (!scan && example && report===EXAMPLE) exampleScan();
      el('issue').value=scan?.repo||report.repo;
      drawScout();
    } else el('issue').value=report?.url||'';
  }
  for (const id of ['single','multi','saved']) el(id).onclick=()=>switchTo(id);
  el('explore').onclick=()=>switchTo('multi');
  el('stop').onclick=cancel;
  el('issue').addEventListener('focus',e=>e.target.select());
  el('issue').addEventListener('input',cancel);
  el('reload').onclick=()=>{
    cancel();
    if (mode==='multi') { el('issue').value=EXAMPLE.repo;exampleScan(); }
    else {el('issue').value=EXAMPLE.url;render(EXAMPLE,true);}
  };
  el('checker').onsubmit=async event=>{
    event.preventDefault();
    cancel();
    fileJob?.abort();fileJob=null;
    el('choose').disabled=el('compare').disabled=false;el('mapStatus').textContent='';
    const text=el('issue').value;
    const controller=job=new AbortController();
    const signal=controller.signal;
    el('run').disabled=true;
    el('report').hidden=el('board').hidden=true;
    el('processing').hidden=false;
    el('progress').textContent='Checking GitHub…';
    try {
      if (mode==='multi') {
        const label=el('label').value;
        const results=await IssueCheck.scout(text,label,{signal,
          progress:(i,n)=>el('progress').textContent='Reading issue '+i+' of '+n+'…'});
        if (signal.aborted) return;
        scan={repo:IssueCheck.repository(text),label,results,now:Date.now(),example:false};
        drawScout();
        note('Scanned '+results.length+' issues.');
      } else {
        const data=await IssueCheck.check(text,fetch,signal);
        if (!signal.aborted) {
          render(data,false);
          if (!data.partial) {
            if (data.state==='open') Rush.field('live');
            if (pins.has(urlKey(data))) Rush.field('watch');
          }
        }
      }
    } catch(error) {
      if (!signal.aborted) showError(error);
    } finally {
      if (job===controller) {job=null;el('processing').hidden=true;el('run').disabled=false;}
    }
  };
  el('expand').onclick=()=>{expanded=!expanded;evidence();if(!expanded)el('tabs').scrollIntoView({block:'nearest'});};
  el('explain').onclick=()=>el('help').showModal();
  el('copySummary').onclick=()=>{
    const r=report;
    const lines=[r.title,r.url,(example?'Saved example · ':'Checked · ')+date(r.now),
      el('advice').textContent+'. '+el('reason').textContent,
      'Assignees: '+r.assignees.length+' · Open PR references: '+r.prs.length+' · Recent interest: '+r.interest.length,
      el('warning').textContent];
    if(fileData) lines.push('File map'+(fileData.partial?' (partial)':'')+' · '+fileData.shared+' shared paths across '+fileData.columns.length+' PRs');
    lines.push(...(fileData?.columns||r.prs.slice(0,3)).map(p=>pullUrl(p.number)));
    copy(el('copySummary'),lines.filter(Boolean).join('\n'));
  };

  function targets() {
    if (!report.prs.length) return [];
    return [Number(el('targetA').value),Number(el('targetB').value)].filter(Boolean);
  }
  function draft() {
    const id=key(report)+'|'+targets().join(',');
    if (!drafts.has(id)) drafts.set(id,{notes:'',done:[]});
    return drafts.get(id);
  }
  function updateProgress() {
    const n=el('steps').children.length;
    const count=draft().done.filter(Boolean).length;
    el('done').textContent=count+' of '+n;
    el('progressBar').max=n;el('progressBar').value=count;
  }
  function showSteps() {
    const ids=targets();
    const focus=el('paths');
    focus.replaceChildren();
    for (const id of ids) {
      const files=Plan.focus(fileData,id);
      const a=link(pullUrl(id)+'/files','#'+id); a.append(icon('out'));
      const p=make('div');
      p.append(a,make('span',files.length?files.map(s=>s.split('/').pop()).join(' · '):report.prs.find(pr=>pr.number===id).title));
      p.title=files.join('\n');focus.append(p);
    }
    const steps=el('steps'), saved=draft();
    steps.replaceChildren();
    Plan.steps(report,ids).forEach((text,i)=>{
      const label=make('label'), box=make('input');
      box.type='checkbox';box.checked=!!saved.done[i];
      box.onchange=()=>{saved.done[i]=box.checked;updateProgress();};
      label.append(box,make('span',text));steps.append(label);
    });
    el('notes').value=saved.notes;
    updateProgress();
  }
  function selectTargets(ids) {
    for (const [i,select] of [el('targetA'),el('targetB')].entries()) {
      select.replaceChildren();
      if (i===1) select.add(new Option('Just one PR',''));
      for (const p of report.prs) {
        if (i===1 && p.number===ids[0]) continue;
        const opt=new Option('#'+p.number,String(p.number));
        opt.title=p.title;select.add(opt);
      }
      select.value=ids[i]||'';
    }
    const split=fileData && !fileData.partial && fileData.groups.length>1;
    el('planWhy').textContent=split?'Try one PR from each file group. Repeat the same steps on both versions.':'Choose a PR to test, or compare two using the same steps.';
    showSteps();
  }
  const choiceKey=()=>key(report)+'|'+(fileData?.columns.map(p=>p.number).join(',')||'');
  el('plan').onclick=()=>{
    el('planSource').textContent=(example?'Example · ':'')+report.repo+' #'+report.number;
    el('planTitle').textContent=report.prs.length?'Your test plan':'Your contribution plan';
    el('planIssue').textContent=report.title;
    el('targets').hidden=!report.prs.length;
    const ids=choicesByIssue.get(choiceKey());
    selectTargets(ids?.length && ids.every(n=>report.prs.some(p=>p.number===n))?ids:Plan.defaults(report,fileData));
    el('planner').showModal();
    el('planner').scrollTop=0;
  };
  el('targetA').onchange=el('targetB').onchange=()=>{
    const ids=[...new Set(targets())];
    choicesByIssue.set(choiceKey(),ids);selectTargets(ids);
  };
  el('notes').oninput=()=>draft().notes=el('notes').value;
  function markdown() {
    const {done,notes}=draft();
    return Plan.markdown(report,fileData,targets(),done,notes,example);
  }
  el('copyPlan').onclick=()=>copy(el('copyPlan'),markdown());
  el('downloadPlan').onclick=()=>{
    const url=URL.createObjectURL(new Blob([markdown()],{type:'text/markdown;charset=utf-8'}));
    const a=make('a');
    a.href=url;
    a.download=report.repo.replace('/','-')+'-'+report.number+'-plan.md';
    document.body.append(a);a.click();a.remove();
    if (draft().notes.trim()) Rush.field('notes');
    setTimeout(()=>URL.revokeObjectURL(url),1500);
  };
  loadPins();
  el('reload').click();
})();
