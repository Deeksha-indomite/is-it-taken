// The UI and the Node tests run the same rules. Only GitHub's public REST API is used.
const IssueCheck = (() => {
  function parse(input) {
    const value = input.trim();
    const match = value.match(/^(?:(?:https?:\/\/)?(?:www\.)?github\.com\/)([a-z\d-]+)\/([a-z\d_.-]+)\/issues\/([1-9]\d*)\/?(?:[?#].*)?$/i)
      || value.match(/^([a-z\d-]+)\/([a-z\d_.-]+)#([1-9]\d*)$/i);
    if (!match || /^\.{1,2}$/.test(match[2]) || !Number.isSafeInteger(Number(match[3]))) {
      throw new Error('Paste a public GitHub issue URL or use owner/repo#123.');
    }
    const repo = match[1] + '/' + match[2], number = Number(match[3]);
    return {repo, number, url: 'https://github.com/' + repo + '/issues/' + number};
  }

  function intent(text) {
    const plain = text.replace(/```[\s\S]*?(?:```|$)/g, ' ').replace(/^\s*>.*$/gm, ' ')
      .replace(/[’‘]/g, "'").replace(/[*_]/g, '').toLowerCase();
    if (/\b(?:unassign me|i(?:'m| am) (?:not|no longer) working on|i (?:can't|cannot|won't|can no longer) (?:work on|take|continue)|i(?:'m| am) stepping (?:back|away))\b|^\s*\/unassign\b/m.test(plain)) return 'release';
    if (/\b(?:please )?(?:do not|don't) assign\b/.test(plain)) return null;
    if (/\bi(?:'m| am) (?:currently |already )?(?:working on|fixing|implementing)\b|\bi(?:'ll| will) (?:work on|take (?:this|it|the issue)|fix|handle)\b/.test(plain)) return 'Work mentioned';
    if (/\b(?:i(?:'d| would) (?:like|love) to|i want to|can i|may i|could i) (?:work on|take|contribute to|tackle|fix)\b|\bassign (?:me|(?:it|this(?: issue)?) to me)\b|^\s*\/(?:assign(?:-me)?|claim)\b/m.test(plain)) return 'Interest expressed';
    return null;
  }

  function analyse(issue, events, {now = Date.now(), partial = false} = {}) {
    if (issue.pull_request) throw new Error('That number belongs to a pull request. Enter an issue number instead.');
    const ref = parse(issue.html_url);
    const prs = new Map(), people = new Map();
    const prefix = ('https://github.com/' + ref.repo + '/pull/').toLowerCase();
    const repo = ref.repo.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const fixPattern = new RegExp('\\b(?:fix(?:es|ed)?|close[sd]?|resolve[sd]?)\\s*:?\\s*\\[*' +
      '(?:(?:' + repo + ')?#|https://github\\.com/' + repo + '/issues/)' + ref.number + '\\b', 'i');
    for (const event of events) {
      if (event.event === 'cross-referenced') {
        const pr = event.source?.issue;
        if (!pr?.pull_request || !Number.isSafeInteger(pr.number) ||
            pr.html_url?.toLowerCase() !== prefix + pr.number) continue;
        // A fork can reference the same ticket. Count only distinct, open, upstream PRs.
        if (pr.state !== 'open') { prs.delete(pr.number); continue; }
        const fix = fixPattern.test((pr.body || '').replace(/<!--[\s\S]*?-->/g, ' ').replace(/^\s*>.*$/gm, ' '));
        prs.set(pr.number, {number: pr.number, title: pr.title, fix, draft: !!pr.draft});
      }
      if (event.event !== 'commented') continue;
      const user = event.user || event.actor;
      const time = Date.parse(event.created_at);
      if (!user?.login || user.type === 'Bot' || /\[bot\]$/i.test(user.login) ||
          !Number.isFinite(time) || time > now || now - time > 30 * 86400000) continue;
      const kind = intent(event.body || '');
      if (!kind) continue;
      const author = user.login.toLowerCase();
      if (people.get(author)?.time > time) continue;
      people.set(author, {kind, time, id: String(event.html_url || '').match(/#issuecomment-(\d+)$/)?.[1] || ''});
    }
    const assignees = (issue.assignees || []).map(a => a.login);
    return {...ref, title:issue.title, state:issue.state, locked:!!issue.locked,
      labels:(issue.labels || []).map(l => l.name || l), assignees, partial, now,
      prs:[...prs.values()].sort((a,b) => Number(b.fix) - Number(a.fix) || b.number - a.number),
      interest:[...people.values()].filter(p => p.kind !== 'release').sort((a,b) => b.time - a.time)};
  }

  function verdict(r) {
    const n = r.prs.length;
    if (r.state !== 'open') return ['closed','Issue closed','Check the resolution on GitHub before considering any follow-up work.'];
    if (n) {
      const start = r.assignees.length ? 'The issue has an assignee and ' : 'No assignee, but ';
      return ['busy','Check existing work first',start + (r.partial ? 'at least ' : '') + n +
        (n === 1 ? ' open pull request references this issue.' : ' open pull requests reference this issue.') +
        ' See whether you can help test a fix.'];
    }
    if (r.assignees.length) return ['busy','Already assigned','Review the assignee list and coordinate before starting a second fix.'];
    if (r.locked) return ['closed','Discussion locked','Check the project guidelines and recent activity before doing any work.'];
    if (r.partial) return ['ask','Check the full timeline','Some activity could not be checked. Read the discussion on GitHub before starting.'];
    if (r.interest.length) return ['ask','Ask before starting','Someone expressed interest in the past 30 days. Check the discussion to see if help is welcome.'];
    return ['clear','Worth exploring','No assignee, open PR reference or recent interest detected in the activity checked. Read the project guidelines before you start.'];
  }

  async function get(url, fetcher, signal) {
    const controller = new AbortController();
    const cancel = () => controller.abort();
    signal?.throwIfAborted();
    signal?.addEventListener('abort',cancel,{once:true});
    const timer = setTimeout(() => controller.abort(), 16000);
    try {
      const r = await fetcher(url,{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer'});
      if (r.status === 404) throw new Error('Issue or repository unavailable. Check the link and make sure the repository is public.');
      if (r.status === 403 || r.status === 429) throw new Error('GitHub limited the request. Try again later or open the example.');
      if (!r.ok) throw new Error('GitHub returned HTTP ' + r.status + '. Try again in a moment.');
      return {body:await r.json(),more:/rel="next"/.test(r.headers.get('link') || '')};
    } catch (e) {
      signal?.throwIfAborted();
      if (e.name === 'AbortError' || e instanceof TypeError) throw new Error('Could not reach GitHub. Check your connection or load the offline example.');
      throw e;
    } finally { clearTimeout(timer); signal?.removeEventListener('abort',cancel); }
  }

  async function inspect(issue, fetcher, signal, pages) {
    if (issue.pull_request || issue.state !== 'open') return analyse(issue,[]);
    const {repo,number} = parse(issue.html_url);
    const base = 'https://api.github.com/repos/' + repo + '/issues/' + number;
    const events = [];
    let partial = true;
    for (let page=1; page<=pages; page++) {
      try {
        const result = await get(base + '/timeline?per_page=100&page=' + page,fetcher,signal);
        if (!Array.isArray(result.body)) break;
        events.push(...result.body);
        if (!result.more) {
          partial = false;
          break;
        }
      } catch { signal?.throwIfAborted(); break; }
    }
    if (issue.comments > events.filter(e => e.event === 'commented').length) partial = true;
    return analyse(issue,events,{partial});
  }

  async function check(input, fetcher = fetch, signal) {
    const {repo, number} = parse(input);
    const {body:issue} = await get('https://api.github.com/repos/' + repo + '/issues/' + number,fetcher,signal);
    return inspect(issue,fetcher,signal,3);
  }

  function repository(input) {
    const value=input.trim().replace(/^(?:https?:\/\/)?(?:www\.)?github\.com\//i,'')
      .replace(/\/(?:issues(?:[?#].*)?)?$/i,'').replace(/\.git$/i,'');
    if (!/^[a-z\d-]+\/[a-z\d_.-]+$/i.test(value) || /\/\.{1,2}$/.test(value)) {
      throw new Error('Enter a public repository URL or owner/repo.');
    }
    return value;
  }

  async function scout(input,label,{signal,progress=()=>{},fetcher=fetch}={}) {
    const repo=repository(input);
    const query='?state=open&per_page=50&sort=updated&direction=desc' +
      (label ? '&labels='+encodeURIComponent(label) : '');
    const {body}=await get('https://api.github.com/repos/'+repo+'/issues'+query,fetcher,signal);
    if (!Array.isArray(body)) throw new Error('GitHub did not return an issue list.');
    const choices=body.filter(i=>!i.pull_request && i.state==='open' && !i.assignees?.length && !i.locked).slice(0,5);
    const results=[];
    for (const issue of choices) {
      signal?.throwIfAborted();
      progress(results.length+1,choices.length);
      results.push(await inspect(issue,fetcher,signal,3));
    }
    return results;
  }

  // Order by observed activity, without assigning arbitrary confidence percentages.
  function ranked(list, goal) {
    function tier(r) {
      if (r.locked || r.state!=='open' || r.assignees.length) return 5;
      if (r.partial) return 4;
      if (goal==='test') return r.prs.length ? 0 : r.interest.length ? 2 : 1;
      return r.prs.length ? 2 : r.interest.length ? 1 : 0;
    }
    return [...list].sort((a,b)=>tier(a)-tier(b) ||
      (goal==='test' ? b.prs.length-a.prs.length : a.prs.length-b.prs.length) ||
      a.interest.length-b.interest.length);
  }

  async function changes(report,selected,{signal,progress=()=>{},fetcher=fetch}={}) {
    const repo=repository(report.repo);
    const ids=[...new Set(selected)];
    if (!ids.length || ids.length>5 || !ids.every(id=>Number.isSafeInteger(id) && report.prs.some(p=>p.number===id))) {
      throw new Error('Select between one and five PRs from this issue.');
    }
    const results=[];
    for (const number of ids) {
      signal?.throwIfAborted();
      progress(results.length+1,ids.length);
      const url='https://api.github.com/repos/'+repo+'/pulls/'+number+'/files?per_page=100';
      const {body,more}=await get(url,fetcher,signal);
      if (!Array.isArray(body)) throw new Error('GitHub did not return the changed files.');
      const files=body.map(({filename,additions,deletions})=>({filename,additions,deletions}));
      results.push({number,files,partial:more});
    }
    return results;
  }

  // Each component joins PRs that share an exact path, directly or through another PR.
  function overlap(columns) {
    const paths=new Map();
    const components=columns.map(c=>[c.number]);
    for (const column of columns) {
      for (const file of column.files) {
        if (!paths.has(file.filename)) paths.set(file.filename,new Map());
        paths.get(file.filename).set(column.number,file);
      }
    }
    const rows=[...paths].map(([path,hits])=>({path,hits}));
    for (const row of rows) {
      const touching=components.filter(group=>group.some(n=>row.hits.has(n)));
      for (const tail of touching.slice(1)) {
        touching[0].push(...tail);
        components.splice(components.indexOf(tail),1);
      }
    }
    const groupOf=n=>components.findIndex(group=>group.includes(n));
    const colOrder=n=>columns.findIndex(c=>c.number===n);
    for (const group of components) group.sort((a,b)=>colOrder(a)-colOrder(b));
    const order=components.flat().map(n=>columns[colOrder(n)]);
    for (const r of rows) r.group=groupOf(r.hits.keys().next().value);
    rows.sort((a,b)=>a.group-b.group || b.hits.size-a.hits.size || a.path.localeCompare(b.path));
    return {columns:order,rows,groups:components,shared:rows.filter(r=>r.hits.size>1).length,
      partial:columns.some(c=>c.partial)};
  }

  function snapshot(report, example=false) {
    return {url:report.url,title:report.title,now:report.now,example,state:report.state,
      prs:report.prs.map(p=>p.number),interest:report.interest.length,
      assignees:report.assignees.slice(),partial:report.partial};
  }

  function differences(previous,r) {
    if (!previous || previous.url.toLowerCase()!==r.url.toLowerCase()) return [];
    const messages=[];
    if (r.state!==previous.state) messages.push('Issue '+ (r.state==='open' ? 'reopened' : 'closed'));
    if (r.state!=='open') return messages;
    if ([...previous.assignees].sort().join()!==[...r.assignees].sort().join()) messages.push('Assignees changed');
    if (previous.state==='open' && !r.partial && !previous.partial) {
      const added=r.prs.filter(p=>!previous.prs.includes(p.number));
      const removed=previous.prs.filter(id=>!r.prs.some(p=>p.number===id));
      if (added.length) messages.push('New PR references '+added.map(p=>'#'+p.number).join(', '));
      if (removed.length) messages.push('No longer listed '+removed.map(n=>'#'+n).join(', '));
      if (previous.interest!==r.interest.length) messages.push('Recent interest '+previous.interest+' → '+r.interest.length);
    } else if (previous.partial || r.partial) messages.push('Partial activity. PR and interest changes unavailable');
    return messages;
  }
  return {parse,intent,analyse,verdict,check,repository,scout,ranked,changes,overlap,snapshot,differences};
})();
if (typeof module !== 'undefined') module.exports = IssueCheck;
