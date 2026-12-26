// Generate a checklist from the actual PR selection. No text is posted to GitHub.
const Plan = (() => {
  function defaults(report,map) {
    if (!report.prs.length) return [];
    if (!map) return [report.prs[0].number];
    return map.groups.slice(0,2).map(group=>group[0]);
  }
  function focus(map,id) {
    if (!map) return [];
    return map.rows.filter(row=>row.hits.has(id)).sort((a,b)=>{
      const test=path=>/(^|[./_-])(tests?|specs?)([./_-]|$)/i.test(path);
      return Number(test(a.path))-Number(test(b.path)) || b.hits.size-a.hits.size;
    }).slice(0,2).map(row=>row.path);
  }
  function steps(r,ids) {
    const first=r.partial ? 'Read the missing activity on GitHub and confirm the scope.' :
      'Read the issue and the project’s contribution guide. Check the expected behavior.';
    if (!ids.length) {
      const next=r.locked ? 'Check the project’s preferred discussion channel before starting.' :
        r.assignees.length || r.interest.length ? 'Check who is working on this and ask where help is useful.' :
        'Confirm the scope with the maintainer before starting a patch.';
      return [first,next,'Record the smallest example that demonstrates the problem or need.',
        'Propose one small change and a concrete way to verify it.'];
    }
    const shortcut=r.title.match(/\b(?:Ctrl|Cmd|Shift|Alt)\s*\+\s*\w+\b/i)?.[0];
    const baseline=shortcut ? 'Try '+shortcut+' on the current version. Record focus and keyboard behavior.' :
      'Try the reported behavior on the current version. Record your setup and baseline.';
    return [first,baseline,...ids.map(n=>'Repeat the same steps on PR #'+n+' and note what changes.'),
      ids.length>1 ? 'Compare both results and note any regression to share with the maintainers.' :
      'Check an edge case and write a short, reproducible report for the PR author.'];
  }
  const escapeMd = value=>String(value).replace(/[\r\n]+/g,' ').replace(/[\\`*_\[\]<>#!|~]/g,'\\$&');
  function markdown(r,map,ids,done,notes,example) {
    const lines=['# '+(ids.length?'Test plan':'Contribution plan')+' for '+escapeMd(r.repo)+' #'+r.number,
      '',escapeMd(r.title),r.url,'',(example?'Saved example':'Checked')+' · '+new Date(r.now).toISOString().slice(0,10),
      '', '## Evidence','',r.prs.length+' open PR references · '+r.assignees.length+' assignees · '+r.interest.length+' recent expressions of interest'];
    if (r.partial) lines.push('Incomplete timeline. Check the original discussion.');
    if (r.locked) lines.push('Discussion locked.');
    if (map?.partial) lines.push('Only the first 100 changed files per PR were checked.');
    for (const id of ids) {
      lines.push('','### PR #'+id+' · '+escapeMd(r.prs.find(p=>p.number===id).title),
        'https://github.com/'+r.repo+'/pull/'+id);
      for (const path of focus(map,id)) lines.push('- Inspect '+escapeMd(path));
    }
    lines.push('','## Checklist','',...steps(r,ids).map((step,i)=>'- ['+(done[i]?'x':' ')+'] '+step),
      '','## Observations','',notes.trim() || 'Record the setup, expected result and what you observed.','');
    return lines.join('\n');
  }
  return {defaults,focus,steps,markdown};
})();
if (typeof module !== 'undefined') module.exports = Plan;
