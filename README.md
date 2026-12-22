# ATLAS Lab website

The website of ATLAS Lab at the Technion: a static site built with
[Eleventy](https://www.11ty.dev/) and published by GitHub Pages at
https://technion-atlas-lab.github.io. Content lives in plain JSON files; pages are rendered
from templates at build time. No CMS, no database.

## Editing content

Edit a file, commit it and push to `main`: GitHub Actions builds the site, tests it and
publishes it. You do **not** need to run anything locally to publish. When the content has a
problem, such as a missing photo or an empty name, the build stops and names the file, the
item and what to fix; the site stays as it was until a later push fixes it.

| To change | Edit |
|---|---|
| The lab's name and description, contact details, social links, menu and footer links | [`src/_data/site.json`](src/_data/site.json) |
| Members | [`src/_data/members.json`](src/_data/members.json) |
| Alumni | [`src/_data/alumni.json`](src/_data/alumni.json) |
| Publications | [`src/_data/publications.json`](src/_data/publications.json) |
| Research Areas, and the intro on Research | [`src/_data/research.json`](src/_data/research.json) |
| News items, including the Events in Home's Upcoming Events band | [`src/_data/news.json`](src/_data/news.json) |
| Student Projects | [`src/_data/projects.json`](src/_data/projects.json) |
| Past Projects | [`src/_data/pastProjects.json`](src/_data/pastProjects.json) |
| Project Courses | [`src/_data/projectCourses.json`](src/_data/projectCourses.json) |
| Partners | [`src/_data/partners.json`](src/_data/partners.json) |
| A page's text, its banner and its description for search engines | The page's file in [`src/`](src/) (`index.njk` is Home) |
| How a card or a Publication's row looks | [`src/_includes/components/cards.njk`](src/_includes/components/cards.njk) |
| The header and the footer | [`src/_includes/partials/`](src/_includes/partials/) |
| Colours, fonts and layout | [`src/assets/css/styles.css`](src/assets/css/styles.css) |
| The menu button, the sticky header, the Publications search, the Agent network, and how a passed Event leaves the Upcoming Events band | [`src/assets/js/main.js`](src/assets/js/main.js) |

### Publications

- `preprints` holds the Preprints and `published` the rest. When a Preprint is published, move
  it to `published` and update its `venue` and `year`.
- `doi` and `arxiv` are the bare identifiers (`10.1234/example`, `2601.01234`), not links.
- `researchAreas` lists the `id` of each of its Research Areas in `research.json`.
- The site lists Publications newest year first; within a year, in the file's order.

### Research Areas

- The `id` is the area's address (`/research/agent-security/`) and the name Publications list
  it by.
- An area appears on the site only once a Publication lists it.
- `bannerPhoto` is the photo behind the title of the area's page; without one, the page shows
  Research's.

### News items

- `date` is `2026-03-14`, or `2026-03` when the day is not known.
- `type` is `event`, `talk`, `press`, `award` or `visit`.
- An `event` also shows in the Upcoming Events band on Home, soonest first, leading to it on
  News, until its date has passed; then it leaves the band by itself. With no event to come,
  Home shows no band.
- The title is the item's address on News (`/news/#<title-in-lowercase-with-hyphens>`), so two
  News items need different titles.
- `publication` is the title of a Publication in `publications.json`; the item then cites it.

### Student Projects

- `projectSupervisors` lists Members by their `id` in `members.json`, in `[ ]` even for one.
- The page lists the projects the lab offers now under "Proposed Projects". Once students have
  done a project, move its entry to `pastProjects.json` and delete its `projectSupervisors`;
  delete one no longer offered that nobody did.
- A project's PDF goes in [`src/assets/projects/`](src/assets/projects/), and its `pdf` is
  `/assets/projects/<file>.pdf`.

### Past Projects

- An entry has a Student Project's fields but `projectSupervisors`: a Past Project names no
  Project Supervisor. Projects lists them under "Past Projects", below the Student Projects, in
  the file's order.

### Project Courses

- Projects lists them above the Student Projects, in the file's order.
- `number` is the course's eight-digit Technion number, in quotes: `"02360509"`.

### Members and Alumni

- `members.json` groups the Members by role; `"photo": null` gives an Initials avatar.
- When someone leaves the lab, move their entry to `alumni.json`, keeping `name` and `photo`,
  and replace the rest with `currentPosition` and, optionally, a `link`.

### Pictures

Commit a picture to its folder in [`src/assets/images/`](src/assets/images/) and give its
address, such as `/assets/images/people/jane-doe.jpg`, where the table says. The site
publishes it unchanged, so crop it to size and remove its location data first. Use a picture
the lab made, or one whose license lets a public website show it with no credit (public domain,
CC0, Unsplash or Pexels), and record where it came from in the
[Photo rights](docs/photo-rights/README.md) in the same commit.

| Picture | Folder | Size | Address goes in |
|---|---|---|---|
| A Member's or Alumnus's photo | `people/` | Square, about 600 × 600 | Their `photo` |
| A Research Area's image | `research/` | Landscape, about 1200 × 900 | The area's `image` |
| A News item's image | `news/` | 4:3, about 800 × 600 | The item's `image` |
| A Student Project's, Past Project's or Project Course's image | `projects/` | 4:3, about 1200 × 900 | The project's or course's `image` |
| A Partner's logo | `partners/` | Wide, on a transparent or white ground | The Partner's `logo` |
| A Banner photo | `banners/` | Wide, about 1920 × 800 | `bannerPhoto` at the top of the page's file; for a Research Area's page, the area's `bannerPhoto` in `research.json` |

## Running it locally (optional: only to preview before you push)

Requires Node.js 22.12 or newer.

```bash
npm ci                            # first time, and after package-lock.json changes
npm run serve                     # preview at http://localhost:8080, rebuilding on every change
npx playwright install chromium   # once, before the first npm test
npm test                          # build the site and run the checks in tests/
```

## Deployment

[`.github/workflows/site.yml`](.github/workflows/site.yml) builds and tests the site on every
push to `main`, and publishes it only when both pass. In the repo: **Settings → Pages → Build
and deployment → Source: GitHub Actions.**

At Go-live, CS IT points the lab's Technion subdomain at GitHub Pages; then set the custom
domain in Settings → Pages and `url` in `site.json` to match.

## Working with Claude Code

[`CLAUDE.md`](CLAUDE.md) gives the agent its workflow and rules. Claude Code offers to install
the `mattpocock-skills` plugin the first time you trust this folder. The usual flow: an idea or
issue → `/grill-with-docs` → `/to-spec` → `/to-tickets` → `/implement` each ticket → review →
push to `main`. Colleagues' bug reports and ideas arrive as issues and go through `/triage`.

To look up the lab's papers, the agent uses the [alphaXiv](https://www.alphaxiv.org/docs/mcp)
connector that [`.mcp.json`](.mcp.json) names. Claude Code asks to approve it the first time you
open this folder; then type `/mcp`, pick `alphaxiv` and sign in with an alphaXiv account. The
file holds only the connector's address, so each person signs in with their own account.

For the agent to see the
site in a browser, install its Playwright CLI once per machine, and again after updating
`@playwright/cli`:

```bash
npm install -g "@playwright/cli@$(node -p "require('@playwright/cli/package.json').version")"
npx playwright-cli install-browser chrome-for-testing
```
