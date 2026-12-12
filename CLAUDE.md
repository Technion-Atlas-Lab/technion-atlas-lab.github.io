# ATLAS Lab website

The public website of ATLAS Lab at the Technion: a static Eleventy site that GitHub Pages serves from this repo (ADR-0001). The README gives the commands and, for each thing on the site, the file to edit.

## Workflow

The Maintainer runs several sessions at once, each on its own issue in a git worktree of its own. Each session hands its work to the Maintainer for review, then lands it by pushing to `main`, even when a skill says otherwise. CI builds the site and runs the tests on every push to `main`, and publishes only when both pass; a failing commit stays unpublished until a later commit fixes it.

1. **Create your worktree** before your first edit: call `EnterWorktree` with a name for your issue (`issue-125`). Then run `npm ci`: each worktree has its own `node_modules`.
2. **Commit on the worktree's branch** until the change is done (below).
3. **Hand it over for review:** start `npm run serve` in the background in your worktree, report (below) with the address it prints, and stop there, with nothing pushed and the worktree open. Each change the Maintainer asks for is made in this same worktree and committed on this branch, then checked and reported the same way. The review ends when the Maintainer tells you to land the change.
4. **Land it:** stop your server and `git fetch origin`. `git diff --stat HEAD...origin/main` lists what landed meanwhile: when it changes `CODING_STANDARDS.md`, `GLOSSARY.md` or a page you changed, check your change against them again, and view that page again after the rebase. Then `git rebase origin/main`, run `npm test` again, and `git push origin HEAD:main`. When your commit closes a ticket, `gh issue view <n>` shows no `- [ ]` before you push. When the push is refused because `main` moved, repeat this step. A rebase conflict keeps both sessions' changes; when it cannot, stop and ask the Maintainer.
5. **Delete the worktree** once the push has landed: call `ExitWorktree` with `action: "remove"`. It refuses while your commits are missing from the main checkout's `main`, which lags behind `origin/main` until step 6 pulls it there. Check that nothing would be lost (`git status` is clean and `git merge-base --is-ancestor HEAD origin/main` succeeds), then call it again with `discard_changes: true`: the Maintainer approves that call whenever this check passes. A CI failure after the push is fixed from a new worktree.
6. **Update the main checkout.** Back in it after step 5, when it is on `main` and `git status` is clean, run `git pull --ff-only`, then `npm ci` if the pull changed `package-lock.json`. Any other state is the Maintainer's work in progress: leave it as it is and say so in your report.

### Sharing the machine

- Change only your own worktree and branch, plus step 6's update of the main checkout. The main checkout and the other folders under `.claude/worktrees/` belong to other sessions: leave their files, branches and worktrees as they are.
- `main` only moves forward: push fast-forwards, and never `--force`, so no other session's commit is lost.
- Set work aside with a WIP commit on your branch. The git stash is one stack shared by every worktree, so another session could pop your entry, or you theirs.
- Run every `playwright-cli` command from your worktree's root, in a browser session named after your worktree (`playwright-cli -s=issue-125 open ...`), and close only that one: `close-all` and `kill-all` close other sessions' browsers too. The root holds its settings (`.playwright/cli.config.json`); from another folder it fails with "Chromium distribution 'chrome' is not found".

## When a change is done

A change is done when each of these holds:

1. `npm test` passes.
2. Each changed page has been viewed with the `playwright-cli` skill at 390, 768 and 1280 px wide. After a follow-up change, view again only the pages and widths it touched.
3. Each change in behaviour (the menu, the search, the sticky header, an animation) has been walked through in the browser with `playwright-cli`.
4. Each of the ticket's acceptance criteria holds, checked one by one against the change, and its box is ticked in the ticket (`gh issue edit <n> --body-file`), so the commit that closes the ticket closes it complete. When a criterion cannot hold, ask the Maintainer before landing.
5. The README's "To change X, edit Y" table names whatever the change added, moved or renamed that the Maintainer edits, so the site stays editable without an agent.

## Rules

Each rule gives its reason, so you can tell when it bends.

- **No third-party requests**: fonts, scripts, images and styles are the site's own, and videos and maps are plain links, so a visit is never shared with another site.
- **Stay minimal**: one stylesheet, one script and JSON data, with every colour a custom property in `:root`. A new dependency, build step or file type waits for the Maintainer's approval, so the repo never grows back into the one ADR-0001 replaced.

## Where to look

- `GLOSSARY.md`: the lab's terms. Name things with them, in code, page text and issues alike.
- `CODING_STANDARDS.md`: the standards a change's code and page text meet. Read it before writing either.
- `docs/research/adesnik-inventory.md`: the Adesnik Lab's site, the model for this site's architecture, design and behaviour. Read it before building or changing a page. Where a ticket and Adesnik differ, or a change would add something Adesnik lacks, build it Adesnik's way and raise the difference as a decision.
- `docs/photo-rights/README.md`: where each picture the lab did not make came from. A picture added or replaced gets its row in the same commit.
- `docs/adr/`: the big decisions and why. A change that would contradict one goes to the Maintainer first.

## Reporting to the Maintainer

End each report with, in plain words:

1. The decisions left to the Maintainer, numbered, each with your recommendation.
2. Where the change stands. Before landing: the commit on your branch, the preview address, and a request to land it once the Maintainer is satisfied. After landing: the commit, its CI run (`gh run list --branch main -L1`), the ticket (a commit message ending in `Closes #n` closes it), and when it is live (a few minutes after CI passes).

## Agent skills

### Issue tracker

Issues are tracked in this repo's GitHub Issues (`Technion-Atlas-Lab/technion-atlas-lab.github.io`) via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Default five-role vocabulary (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
