# Is It Taken?

An open issue can have zero assignees and still be referenced by fourteen open pull requests. Is It Taken? helps new open-source contributors decide whether to start a fix, ask the maintainer, or test work that already exists.

![Example showing 14 open pull requests on an unassigned issue](preview.png)

## Try it

Open **index.html** in a browser. No install, token or account is required. The saved example works offline.

1. Open [Excalidraw issue #9276](https://github.com/excalidraw/excalidraw/issues/9276) and look for assignees.
2. In the app, compare the **Pull requests**, **Recent interest** and **Assignees** tabs. Click a row to read the original evidence on GitHub.
3. Paste a public GitHub issue link or enter `owner/repo#123`. Select **Check issue** for live data. **Load example** restores the snapshot from 26 December 2026.
4. Use **Find another issue** to search the same repository for unassigned issues labeled “good first issue” without a linked PR. GitHub's linked-PR filter can miss references in the discussion. Run the checker on any new candidate.

## Case Rush

Select **Play now** to practice on a rotating set of three cases. Each run asks you to read an issue, compare file changes and make a contribution decision. Answers have explanations. The 18 cases draw on the saved Excalidraw data and illustrative contribution scenarios. No GitHub requests are made during play.

![One Case Rush question](case-rush.png)

- **Daily set** rotates at local midnight. **Shuffle** favors unsolved cases. Each run has one question from each category.
- **60-second rush** gives you a shared clock across three questions. **Untimed practice** lets you take as long as you like.
- Use the **A**, **B** and **C** keys or tap an answer. The clock pauses while you read feedback or switch tabs. Use the pause button to resume or end a run.
- Correct answers score 100 points, then 125 and 150 for consecutive hits. An incorrect answer breaks the combo. A perfect timed run adds the number of whole seconds left. Practice earns XP without affecting the timed record.

## Badge collection

Open **Badges** to view unlock instructions and download earned designs as SVGs. The image below shows a sample run. New players start with an empty collection.

![A sample run with three badges unlocked](badges.png)

| Activity | Badges |
| --- | --- |
| Solve one, nine or all 18 distinct cases | First clue, Sharp eye, Case closed |
| Get three correct in a run, or finish a perfect timed run with 30 seconds left | Hat trick, Lightning |
| Stay active for three consecutive days | On fire |
| Save an issue, open a Repo scout result or compare two or more PRs | Trail marker, Pathfinder, Pattern finder |
| Add notes and download a plan | Field notes |
| Check a live open issue or recheck a saved issue | Live wire, Night watch |

A newly solved case earns 10 XP and each new badge earns 20 XP. The six ranks are Rookie (0), Scout (40), Sleuth (100), Detective (200), Chief detective (300) and Legend (420). There is no XP for repeating a solve or collecting the same badge twice. Solve one case or complete any field activity on a new local calendar day to keep your streak. A missed day resets only the streak.

Progress uses local browser storage. It does not sync between devices. Clearing browser data can erase progress. With storage disabled, progress lasts until reload. Unfinished runs and draft notes stay in memory only. The app’s badges represent activity in this tool and are independent of GitHub or SWoC recognition.

## Three ways to contribute

**Compare existing fixes.** Select **File map** on an issue with open PR references. Choose up to five PRs and load their changed files. The example map is preloaded. Select a filename to show its full path. Open a colored cell to inspect the PR on GitHub. Values show added and removed lines.

The map groups PRs connected by shared file paths, including indirect connections. In the example, [#12919](https://github.com/excalidraw/excalidraw/pull/12919/files) and [#12839](https://github.com/excalidraw/excalidraw/pull/12839/files) both change the search action and its tests. The other three PRs touch the Help dialog. Across the five PRs, six of eight file paths appear more than once. The map cannot determine whether edits conflict or whether the PRs fix the same behavior.

**Test a change.** Click **Build test plan**. With a file map, the planner picks a representative from each of the first two groups. You can change both PRs. Check off steps, record observations and copy or download a Markdown file. Each PR selection has a separate draft that lasts until the page reloads. If the issue has no PRs, the app suggests a contribution checklist instead.

![A checklist for testing two PRs](test-plan.png)

**Find an issue.** Open **Repo scout**, choose a label and enter a repository such as `excalidraw/excalidraw`. The scan considers up to five unassigned, unlocked issues among the 50 most recently updated matching results. Switch between **Start a fix** and **Test a PR** to rank the same set without more network requests. The first view favors fewer signs of existing work. The second prioritizes issues with more open PR references. Incomplete scans come last.

![Repo scout showing an example with four help wanted issues](repo-scout.png)

## Recheck before you start

**Save** records an issue snapshot in browser storage. Choose **Saved → Recheck** to compare current state, assignees, PR numbers and recent interest with that snapshot. To set a new baseline, remove the old snapshot and save the updated issue. There is no background polling. If local storage is blocked, saved issues only last until the page reloads.

## What the first test found

On 26 December 2026, the checker ran on the first five unassigned issues returned by [this Excalidraw query](https://api.github.com/repos/excalidraw/excalidraw/issues?labels=good%20first%20issue&state=open&per_page=30&sort=updated&direction=desc) after excluding pull requests. All five were open and labeled “good first issue”. Their timelines contained the following distinct open PR references from the same repository.

| Issue | Assignees | Open PRs | PRs with fix keywords |
| --- | ---: | ---: | ---: |
| [#1007 · Mobile hints](https://github.com/excalidraw/excalidraw/issues/1007) | 0 | 3 | 2 |
| [#9297 · Point types](https://github.com/excalidraw/excalidraw/issues/9297) | 0 | 2 | 1 |
| [#9276 · Help menu search](https://github.com/excalidraw/excalidraw/issues/9276) | 0 | 14 | 13 |
| [#9503 · Canvas search](https://github.com/excalidraw/excalidraw/issues/9503) | 0 | 14 | 12 |
| [#9656 · Arrow types](https://github.com/excalidraw/excalidraw/issues/9656) | 0 | 9 | 6 |

This small sample favors recently active issues in one repository. A PR can mention an issue without solving it. Counts can change. The offline examples in `example.js` contain public issue metadata, PR summaries, comment links and changed-file counts. They exclude patch contents and comment bodies.

**What changed after testing?** The timeline for #9276 contained 18 open PR references. Four were in a fork. The checker filters by the original repository and deduplicates by PR number. An additional language test prevents “I’ll take a look” from being marked as work in progress.

## How to interpret a result

- A current assignment or open PR is a reason to coordinate. A fix keyword means the PR description contains wording such as “Fixes #123” or “Closes #123”. Check its scope and status yourself.
- Recent interest counts distinct people who used recognized English phrases in the past 30 days. A later recognized withdrawal removes that person's signal. Quoted lines, fenced code and bot comments are ignored. This rule can miss subtle language and can misread intent.
- The app makes up to four read-only requests per check using GitHub's [issue](https://docs.github.com/en/rest/issues/issues#get-an-issue) and [timeline](https://docs.github.com/en/rest/issues/timeline) endpoints. It reads up to 300 timeline events and flags an incomplete scan when the limit is exceeded, comments are missing or a timeline request fails.
- A quiet timeline cannot establish availability. Check contribution rules, private coordination channels you have access to, and maintainer instructions. The checker cannot see private work or unlinked branches.
- Repo scout uses one listing request plus up to three timeline requests per issue. A file comparison uses one [files request](https://docs.github.com/en/rest/pulls/pulls#list-pull-requests-files) per selected PR. Comparisons cover the first 100 changed paths per PR and warn when results are truncated. Renames are matched by the reported current path.
- All analysis happens in the browser. Live requests go directly to GitHub, which applies anonymous rate limits. The app has no analytics, account, database or write access.

## Development

The static site uses plain HTML, CSS and JavaScript. `check.js` holds the rules and API client. `ui.js` renders results and `plans.js` builds checklists and Markdown exports. `rewards.js` holds the case deck, score rules and local progress model. `rush.js` controls gameplay and `medals.js` draws the original SVG badges. The original penguin illustration is in `detective.svg`. DM Sans is bundled under the [SIL Open Font License](OFL.txt).

Run the offline rule tests with Node.js 20 or newer.

```sh
node --test
```

To serve the project locally, run `python3 -m http.server 3000` in this directory and open http://localhost:3000. To build a single portable file, run `python3 bundle.py`. It writes `Is-It-Taken.html`. No build step is required for GitHub Pages.

For GitHub Pages, put the contents of this directory at the repository root and select **Settings → Pages → Deploy from a branch → main → / (root)**.
