# ATLAS Lab website

The public website of ATLAS Lab at the Technion: a static Eleventy site that GitHub Pages serves from this repo (ADR-0001). The README gives the commands and, for each thing on the site, the file to edit.

## Workflow

Commit straight to `main` and push, even when a skill says to use an integration branch, a worktree or a pull request; only a throwaway prototype or research branch stays off `main`. CI builds the site and runs the tests on every push, and publishes only when both pass; a failing commit stays unpublished until a later commit fixes it.

## When a change is done

A change is done when each of these holds:

1. `npm test` passes.
2. Each changed page has been viewed with the `playwright-cli` skill at 390, 768 and 1280 px wide.
3. Each change in behaviour (the menu, the search, the sticky header, an animation) has been walked through in the browser with `playwright-cli`.

## Rules

Each rule gives its reason, so you can tell when it bends.

- **Comments explain why, not what**: the code already says what it does; the reason is what the next reader lacks.
- **Names, messages and page text use the GLOSSARY terms**, so the code and the site speak the Lab's language. A new term goes into `GLOSSARY.md` in the same commit.
- **A content-check error names the data file, the item and the problem in plain English**, so the Maintainer can fix content without reading code.
- **A change updates the README's "To change X, edit Y" table** whenever it adds, moves or renames something the Maintainer edits, so the site stays editable without an agent.
- **No third-party requests**: fonts, scripts, images and styles are the site's own, and videos and maps are plain links, so a visit is never shared with another site.
- **Stay minimal**: one stylesheet, one script and JSON data, with every colour a custom property in `:root`. A new dependency, build step or file type waits for the Maintainer's approval, so the repo never grows back into the one ADR-0001 replaced.

## Where to look

- `GLOSSARY.md`: the Lab's terms.
- `docs/research/adesnik-inventory.md`: the Adesnik Lab's site, the model for this site's architecture, design and behaviour. Read it before building or restyling a page.
- `docs/adr/`: why the big decisions were made.

## Reporting to the Maintainer

End each piece of work with, in plain words:

1. The decisions left to the Maintainer, numbered, each with your recommendation.
2. Where the change stands: the commit, its CI run (`gh run list --branch main -L1`), the ticket (a commit message ending in `Closes #n` closes it), and when it is live (a few minutes after CI passes).

## Agent skills

### Issue tracker

Issues are tracked in this repo's GitHub Issues (`Technion-Atlas-Lab/technion-atlas-lab.github.io`) via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Default five-role vocabulary (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
