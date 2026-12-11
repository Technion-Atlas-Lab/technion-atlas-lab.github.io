# ATLAS Lab website

The website of ATLAS Lab at the Technion: a fast, static site built with
[Eleventy](https://www.11ty.dev/) and published by GitHub Pages at
https://technion-atlas-lab.github.io. Content lives in plain JSON files; pages are
rendered from templates at build time. No CMS, no database.

## Editing content (the common case)

Almost every update is an edit to one file. Commit it and push to `main`: GitHub Actions
builds the site, tests it and publishes it (see [Deployment](#deployment)). You do **not**
need to run anything locally to publish.

The build checks the content first. When something is wrong, such as a photo that is not
there or a name left empty, it stops and lists each problem in plain English: the file, the
person or item, and what to fix. Nothing is published until a later push fixes it.

| To change | Edit |
|---|---|
| The lab's name, full name, mission line or description. The full name is two lines: the name, then what ATLAS stands for | [`src/_data/site.json`](src/_data/site.json) |
| The Lab mailbox, the postal address or the map link | [`src/_data/site.json`](src/_data/site.json), and the Lab mailbox also in the files in [`.github/ISSUE_TEMPLATE/`](.github/ISSUE_TEMPLATE/) (see [Feedback from the lab](#feedback-from-the-lab)). |
| The lab's social links on Contact, such as its LinkedIn page | `social` in [`src/_data/site.json`](src/_data/site.json): one `{ "label": "LinkedIn", "url": "https://..." }` entry per link. Contact lists each under Email, as its label, then a link reading the lab's name. A new link, such as GitHub, is one more entry |
| The menu: which pages it lists, their names and order | `menu` in [`src/_data/site.json`](src/_data/site.json); each `url` must match a page's `permalink` |
| The affiliations, or the links to the Technion's accessibility statement and privacy policy in the footer | [`src/_data/site.json`](src/_data/site.json) |
| The site's address (at Go-live) | `url` in [`src/_data/site.json`](src/_data/site.json), and in [`.github/ISSUE_TEMPLATE/config.yml`](.github/ISSUE_TEMPLATE/config.yml) and [`report-a-problem.yml`](.github/ISSUE_TEMPLATE/report-a-problem.yml) |
| Home: the banner and its buttons, the About band, and the eyebrows, headings and buttons of the Research Areas and the Recent Work band | [`src/index.njk`](src/index.njk) (the name, full name, mission and description on it come from `site.json`, the Research Area cards from `research.json` and the latest four published Publications from `publications.json`, where the 4 in `slice(0, 4)` sets how many); the banner's height is `.hero` in [`src/assets/css/styles.css`](src/assets/css/styles.css) |
| Home's About band picture, its caption and its alt text | The `<figure>` in [`src/index.njk`](src/index.njk); the picture is [`src/assets/images/mechanical-turk.jpg`](src/assets/images/mechanical-turk.jpg). Scale a new picture to about 900 pixels wide and remove its metadata before committing it: the site publishes it unchanged. Record where it came from in the [Photo rights](docs/photo-rights/README.md) |
| Home's agent network: how many agents it has, how its messages move and what an agent does when pointed at | The settings in capitals at the top of the agent network, at the end of [`src/assets/js/main.js`](src/assets/js/main.js); its colours are `.hero__network` in [`src/assets/css/styles.css`](src/assets/css/styles.css) |
| Contact: the banner's eyebrow, title and intro, and the page's wording | [`src/contact.njk`](src/contact.njk) |
| Contact's map tile: its label, its map picture and the credit under it. The tile leads to the map link in `site.json` | [`src/contact.njk`](src/contact.njk); the picture is [`src/assets/images/map-taub-building.png`](src/assets/images/map-taub-building.png), a still picture of the [OpenStreetMap](https://www.openstreetmap.org/) map centred on the building, where the pin stands. A new map picture keeps the "© OpenStreetMap contributors" credit, which its license requires, and its row in the [Photo rights](docs/photo-rights/README.md) |
| The Members on Lab Members: who is in the lab, their role, photo and email | [`src/_data/members.json`](src/_data/members.json) (see [Adding a person](#adding-a-person-and-their-photo)) |
| The Alumni and where they are now | [`src/_data/alumni.json`](src/_data/alumni.json) (see [Adding a person](#adding-a-person-and-their-photo)) |
| A Member's or Alumnus's photo | A file in [`src/assets/images/people/`](src/assets/images/people/), named in their entry (see [Adding a person](#adding-a-person-and-their-photo)) |
| Lab Members' and Alumni's wording: the banners and the links between the two pages | [`src/lab-members.njk`](src/lab-members.njk), [`src/alumni.njk`](src/alumni.njk) |
| Positions: the banner and the text on how to apply. The email address shown is the Lab mailbox in `site.json` | [`src/positions.njk`](src/positions.njk) |
| The Partners on Collaborating with: each has a `name`, and optionally a `link` to its site and a `logo`. A Partner without a logo is shown by its name. The build stops if a name is empty or a logo file is missing | [`src/_data/partners.json`](src/_data/partners.json) |
| A Partner's logo | Commit it to [`src/assets/images/partners/`](src/assets/images/partners/) and set the Partner's `logo` to `/assets/images/partners/<file>`. A wide logo on a transparent or white ground shows best; it is drawn up to 52 px tall |
| Collaborating with: the banner's eyebrow, title and intro | [`src/collaborating-with.njk`](src/collaborating-with.njk) |
| The Student Projects on Projects: add, change or delete one. Delete a project once it is no longer offered (see [Adding a Student Project](#adding-a-student-project)) | [`src/_data/projects.json`](src/_data/projects.json) |
| A Student Project's PDF | Commit it to [`src/assets/projects/`](src/assets/projects/) and set the project's `pdf` to `/assets/projects/<file>.pdf` |
| A Student Project's image | Commit it to [`src/assets/images/projects/`](src/assets/images/projects/) and set the project's `image` to `/assets/images/projects/<file>` (see [Adding a Student Project](#adding-a-student-project)) |
| Projects: the banner's eyebrow, title and intro, and the line above the Student Projects | [`src/projects.njk`](src/projects.njk) |
| How a Student Project looks: its title, Project Supervisors, description, PDF link and image | `studentProjectCard` in [`src/_includes/components/cards.njk`](src/_includes/components/cards.njk) |
| The Publications: add, change or remove one (see [Adding a Publication](#adding-a-publication)) | [`src/_data/publications.json`](src/_data/publications.json) |
| A Publication's Research Areas | Its `researchAreas` in [`src/_data/publications.json`](src/_data/publications.json) (see [Adding a Publication](#adding-a-publication)) |
| The Research Areas: add, change or remove one, and the intro at the top of Research (see [Adding a Research Area](#adding-a-research-area)) | [`src/_data/research.json`](src/_data/research.json) |
| A Research Area's image, which is also the Banner photo on the area's page | Commit it to [`src/assets/images/research/`](src/assets/images/research/) and set the area's `image` to `/assets/images/research/<file>` |
| Research: the banner's eyebrow, title and intro, and the heading above the Research Areas | [`src/research.njk`](src/research.njk) |
| A Research Area's page: the banner's eyebrow, the breadcrumb, the heading and the buttons. Its title and summary come from `research.json` | [`src/research-area.njk`](src/research-area.njk) |
| How a Research Area's row on Research, its card on Home, or a Publication on an area's page, looks, and the "Publications in this research area" link | `researchAreaRow`, `researchAreaCard` and `publicationDetail` in [`src/_includes/components/cards.njk`](src/_includes/components/cards.njk) |
| Publications: the banner's eyebrow, title and intro, the section headings and the search box's wording | [`src/publications.njk`](src/publications.njk) |
| How a Publication's row looks: its year, title, authors, venue, links and Research Areas. Its shorter row in Home's Recent Work band is `recentPublicationRow` | `publicationRow` in [`src/_includes/components/cards.njk`](src/_includes/components/cards.njk). The DOI, arXiv and PDF links themselves, which News's "The paper:" line uses too, are `publicationLinks` in [`eleventy.config.js`](eleventy.config.js) |
| The News items: add, change or remove one (see [Adding a News item](#adding-a-news-item)) | [`src/_data/news.json`](src/_data/news.json) |
| A News item's image | Commit it to [`src/assets/images/news/`](src/assets/images/news/) and set the item's `image` to `/assets/images/news/<file>` (see [Adding a News item](#adding-a-news-item)) |
| News: the banner's eyebrow, title and intro, and how a News item looks | [`src/news.njk`](src/news.njk) |
| The News types and the label each shows | `NEWS_TYPES` in [`eleventy.config.js`](eleventy.config.js) |
| How a News item names its related Publication: its title, venue and year | `publicationCitation` in [`src/_includes/components/cards.njk`](src/_includes/components/cards.njk) |
| What the build checks in the content, and its messages | The content checks in [`eleventy.config.js`](eleventy.config.js) |
| The page-not-found page | [`src/404.njk`](src/404.njk) |
| An inner page's banner: its eyebrow, title, intro and photo | The `eyebrow`, `title`, `intro` and `bannerPhoto` at the top of that page's file in [`src/`](src/) (see [Adding a banner photo](#adding-a-banner-photo)). An intro ends without a full stop. A Research Area's page shows the area's `image` in [`research.json`](src/_data/research.json) |
| A banner photo | A file in [`src/assets/images/banners/`](src/assets/images/banners/), named in the page's `bannerPhoto` (see [Adding a banner photo](#adding-a-banner-photo)) |
| A banner photo's, or another picture's, source and license | Its row in the Photo rights, [`docs/photo-rights/README.md`](docs/photo-rights/README.md) (see [Adding a banner photo](#adding-a-banner-photo)) |
| How a page is described to search engines and in shared links | The `description` at the top of that page's file in [`src/`](src/); a page without one uses `description` in `site.json` |
| What the feedback forms ask | [`.github/ISSUE_TEMPLATE/report-a-problem.yml`](.github/ISSUE_TEMPLATE/report-a-problem.yml), [`.github/ISSUE_TEMPLATE/suggest-an-idea.yml`](.github/ISSUE_TEMPLATE/suggest-an-idea.yml) |
| The header or the footer. The footer's Explore list is the menu, then Alumni | [`src/_includes/partials/header.njk`](src/_includes/partials/header.njk), [`src/_includes/partials/footer.njk`](src/_includes/partials/footer.njk) |
| The colours, fonts and layout | [`src/assets/css/styles.css`](src/assets/css/styles.css) (every colour is in `:root` at the top) |
| The menu button, the sticky header, reveal-on-scroll, the banner photos' parallax, the Publications search or how links to other sites open | [`src/assets/js/main.js`](src/assets/js/main.js) |
| The logo | [`src/assets/images/logo.svg`](src/assets/images/logo.svg), a vector drawing on a transparent ground. A new logo also needs its width and height set in [`src/_includes/partials/header.njk`](src/_includes/partials/header.njk), and the browser-tab icon redrawn from it |
| The browser-tab icon | [`src/assets/images/favicon.png`](src/assets/images/favicon.png), a 180 × 180 copy of the logo on white: iOS puts a transparent icon on black, which would hide the black lettering |

### Adding a Publication

Publications live in [`src/_data/publications.json`](src/_data/publications.json), in two
lists: `preprints` for Preprints and `published` for those published in a journal or at a
conference. Add a Publication to the top of its list:

```json
{
  "title": "The Publication's title",
  "authors": "First Author, Second Author, Third Author",
  "venue": "The journal, conference or preprint server",
  "year": 2026,
  "doi": "10.1234/example",
  "arxiv": "2601.01234",
  "pdf": "https://example.org/the-paper.pdf",
  "researchAreas": ["agent-security"]
}
```

- `title`, `authors`, `venue` and `year` are required. `authors` is one line, written as it
  should appear; `year` is a number, without quotes.
- `doi`, `arxiv` and `pdf` are optional: leave out any the Publication does not have. `doi` is
  the DOI alone, without `https://doi.org/`; `arxiv` is the arXiv identifier alone, such as
  `2601.01234`; `pdf` is a full link to the PDF.
- `researchAreas` tags the Publication with its Research Areas: the `id` of each, from
  [`src/_data/research.json`](src/_data/research.json). The Publication then appears on each
  area's page, and its row on Publications links to them. Leave it out, or write `[]`, for a
  Publication in no Research Area.
- The page lists each list newest year first, so the place in the file matters only within a
  year: there, the file's order is kept. Home's Recent Work band shows the first four
  published Publications as Publications lists them; it never shows a Preprint. When a Preprint is published, move it from `preprints`
  to `published` and update its venue and year.
- The build stops with a message naming the Publication and the problem when a required field is
  empty, a year is not a number, or `researchAreas` names a Research Area that is not in
  `research.json`. When the file is not valid JSON, often for a missing comma
  between two Publications, the message gives the line to look at.

### Adding a Research Area

Research Areas live in [`src/_data/research.json`](src/_data/research.json): first `intro`, the
paragraph at the top of the Research page, then the `areas`, in the order Research and Home show
them. Research gives each area a row, its image and its text swapping sides from one row to the
next; Home gives each a card, three to a row.

```json
{
  "id": "agent-security",
  "title": "Agent security",
  "summary": "Two or three sentences on the Research Area, shown on Research and at the top of its page.",
  "image": "/assets/images/research/agent-security.jpg"
}
```

- Every field is required.
- `id`: lowercase letters, digits and hyphens, different for each area. The area's page is at
  `/research/agent-security/`, and Publications list it by this id.
- `image`: the picture beside the area on Research, at the top of its card on Home, and the
  Banner photo on the area's page. A landscape picture of about 1200 × 900 pixels shows best:
  Research crops it to fill a 4:3 frame, Home a wider 16:10 one, and the banner a wide strip,
  all keeping its middle. Commit it as it is to
  [`src/assets/images/research/`](src/assets/images/research/).
- **An area appears on its own once a Publication lists it** (see
  [Adding a Publication](#adding-a-publication)). Until then it is not on Research or Home and
  has no page, so an area is never shown empty.
- The build stops with a message naming the area and the problem when a field is empty, an id is
  repeated or malformed, or the image file is missing.

### Adding a News item

News items live in [`src/_data/news.json`](src/_data/news.json), one list. The News page shows
them newest first, so an item can go anywhere in the list; items of the same day keep the
file's order.

```json
{
  "date": "2026-03-14",
  "type": "talk",
  "title": "Invited talk at the Example Symposium: Containing Tool-Using Agents",
  "summary": "A sentence or two on what happened.",
  "link": "https://example.org/video/the-talk",
  "publication": "The title of the Publication the item is about",
  "image": "/assets/images/news/the-symposium.jpg"
}
```

- `date`, `type`, `title` and `summary` are required. `date` is written year-month-day and shown
  as "14 March 2026". When the day is not known, write the month alone, year-month: `"2025-10"`
  is shown as "October 2025", after the items dated by day in that month. `type` is one of
  `talk`, `press`, `award` or `visit`, shown as the item's label.
- `link` is optional: a full link to the recording, the article or the event. The item's title
  leads there.
- `publication` is optional: the title of a Publication in
  [`publications.json`](src/_data/publications.json), copied from there (capitals and spacing
  may differ). The item then shows "The paper:" with that Publication's title, venue and year.
- `image` is optional: a picture shown on the right of the item (above the text on a phone).
  Without one, the text takes the item's whole width. It is shown at 4:3, so an image of about
  800 × 600 pixels fits best; another shape is cropped to fit. Commit it to
  [`src/assets/images/news/`](src/assets/images/news/), with its location and other metadata
  removed, and record where it came from in the [Photo rights](docs/photo-rights/README.md), as
  for a banner photo (see [Adding a banner photo](#adding-a-banner-photo)).
- The build stops with a message naming the News item and the problem when a required field is
  empty, the type is not one of the four, the date is not a real day written year-month-day or a
  real month written year-month, no Publication has the `publication` title, or the image file is
  missing.

### Adding a Student Project

Student Projects live in [`src/_data/projects.json`](src/_data/projects.json), a list the
Projects page shows in the file's order. It lists only the projects the lab offers now: when a
project is no longer offered, delete its entry. Add one like this:

```json
{
  "title": "The Student Project's title",
  "projectSupervisors": ["jane-doe", "john-smith"],
  "description": "A short description of what the student will do.",
  "image": "/assets/images/projects/the-project.jpg",
  "pdf": "/assets/projects/the-project.pdf"
}
```

- `title`, `projectSupervisors` and `description` are required. Students' names never appear
  on a Student Project.
- `projectSupervisors` lists one or more Members by their `id` in
  [`src/_data/members.json`](src/_data/members.json), between `[` and `]` even for one. Each
  name on the page links to that Member's card on Lab Members, where students find their email.
- `image` is optional: a picture of the project, shown on the right of its card (above the text
  on a phone). Without one, the text takes the card's whole width. It is shown at 4:3, so an
  image of about 1200 × 900 pixels fits best; another shape is cropped to fit. Commit it to
  [`src/assets/images/projects/`](src/assets/images/projects/).
- `pdf` is optional: a PDF with more details, committed to
  [`src/assets/projects/`](src/assets/projects/). Leave it out and the project shows no
  "Details (PDF)" link.
- The build stops with a message naming the Student Project and the problem when a required
  field is empty, an image or PDF file is missing, or a Project Supervisor is not a Member: an
  Alumnus, someone outside the lab or a misspelt id.

### Adding a person and their photo

A Member goes in [`src/_data/members.json`](src/_data/members.json), in the group for their
role. Each group holds one role, and the groups stay in this order: Lab Director,
Postdoctoral Fellows, PhD Students, MSc Students, Undergraduate Students. Within a group,
people appear in the order of the file.

```json
{ "id": "jane-doe", "name": "Jane Doe", "role": "PhD Student", "photo": "/assets/images/people/jane-doe.jpg", "email": "jane.doe@campus.technion.ac.il" }
```

- `id`: lowercase letters, digits and hyphens, different for each Member. Their card's
  address is `/lab-members/#jane-doe`, and a Student Project names them by it as its Project
  Supervisor.
- `role`: one of Lab Director, Postdoctoral Fellow, PhD Student, MSc Student or Undergraduate
  Student.
- `photo`: `null` for no photo; the card then shows their initials (an Initials avatar).
- `email`: optional. Leave it out and the card shows no email.

**A photo** is a square headshot of about 600 × 600 pixels. Commit it as it is to
[`src/assets/images/people/`](src/assets/images/people/), named after the person
(`jane-doe.jpg`), and give its address in `photo`: `/assets/images/people/jane-doe.jpg`. The site
publishes the file unchanged, so crop it square before committing it.

**When someone leaves the lab,** move their entry to
[`src/_data/alumni.json`](src/_data/alumni.json), keeping `name` and `photo`, and replace the
rest with where they are now:

```json
{ "name": "Jane Doe", "currentPosition": "Research Scientist, Example Company", "photo": "/assets/images/people/jane-doe.jpg", "link": "https://example.org/" }
```

`photo` and `link` are optional; with a `link`, their name on Alumni leads there.

A Project Supervisor must be a Member, so the build stops while a Student Project still names
someone who has left. Give the project another Project Supervisor in
[`src/_data/projects.json`](src/_data/projects.json), or delete it.

### Adding a banner photo

An inner page's banner shows a dot grid, or a photo named in the settings at the top of the
page's file in [`src/`](src/):

```yaml
bannerPhoto: /assets/images/banners/technion-gate-bridge.jpg
```

- Commit the photo to [`src/assets/images/banners/`](src/assets/images/banners/). A wide
  landscape photo of about 1920 × 800 pixels works best: the banner crops it to fit each screen
  and always shows its middle. The site publishes the file unchanged, so remove its location
  first (most phones record where a photo was taken).
- Use a photo the lab took, or one whose license allows it on a public website with no credit
  (public domain, CC0, or the Unsplash or Pexels license). Record where it came from and its
  license in the Photo rights, [`docs/photo-rights/README.md`](docs/photo-rights/README.md), in
  the same commit.
- The photo shows darkened under a navy overlay, so the page's title stays readable over any
  photo. On a wide screen it scrolls more slowly than the page.
- The build stops if the file is missing. Remove `bannerPhoto` to go back to the dot grid alone.

## Running it locally (optional: only to preview before you push)

Install [Node.js](https://nodejs.org/) 22.12 or newer, then:

| Command | What it does |
|---|---|
| `npm ci` | Installs the packages `package-lock.json` pins. Run it once, and again after they change. |
| `npm run serve` | Builds the site and serves it at http://localhost:8080 (or the next free port, as it prints), rebuilding on every change. |
| `npm run build` | Builds the site into `_site/`. |
| `npm test` | Builds the site, then checks it (below). Run `npx playwright install chromium` once first. |
| `npm install -g "@playwright/cli@$(node -p "require('@playwright/cli/package.json').version")"` | One-time install of the bare `playwright-cli` command the agent's `playwright-cli` skill runs, at the version in `node_modules/`. Run it again after updating `@playwright/cli`. |
| `npx playwright-cli install-browser chrome-for-testing` | One-time install of the browser the agent's Playwright CLI opens. `.playwright/cli.config.json` tells the CLI to use it. |

`npm test` builds the site once from the real content, then two checks read it:

- [`tests/check-site.js`](tests/check-site.js) reads the built pages: every menu page was built with a
  `<title>` and one main heading, every internal link and `#anchor` leads somewhere, and no
  page loads anything from another site.
- [`tests/site.spec.js`](tests/site.spec.js) opens every page in a browser at 390, 768, 1024 and
  1280 px: each loads with no errors and no sideways scroll, and the menu button opens and
  closes the menu on a phone. On Publications, it checks that every Publication in the data is
  listed, Preprints first and newest year first, that the search narrows the list, and that each
  row links to its Research Areas. Research shows each Research Area a Publication lists, and
  each area's page lists exactly the Publications that list it, read from the data. On News, it
  checks that every News item is listed newest first, shows its date in words, as a day or a
  month, its title leads to its link, it shows its image, and it names its related
  Publication. It follows "Meet our alumni" from Lab Members and checks that it reaches
  Alumni, showing everyone in `alumni.json`. On each page whose settings name a
  `bannerPhoto`, and on each Research Area's page, whose banner shows the area's image, it
  checks that
  the photo scrolls more slowly than the page on a wide screen, and with it on a phone and when
  the system asks for reduced motion. On Home, it checks that the banner's two buttons lead to
  Research and Positions, that Home shows a card for each Research Area a Publication lists,
  leading to its page, and the latest four published Publications, newest first, with a link
  to Publications, read from the data; and that the agent network moves, stops
  while scrolled out of view, stands still when the system asks for reduced motion, and that an
  agent under the mouse pops up until the mouse moves away. On Projects, it follows each Project
  Supervisor's name and checks that it lands on that Member's card on Lab Members.

They assert nothing about what a page says, apart from the words "Meet our alumni" on Lab
Members, so editing the JSON content never breaks them. The build itself checks the content:
when, say, a Partner's name is empty or a photo file is missing, it stops with a line naming
the file, the item and the problem.

## Deployment

[`.github/workflows/site.yml`](.github/workflows/site.yml) runs on every push to `main`, and
on a manual run from the Actions tab. It builds the site and runs `npm test`; only if both
pass does it publish `_site/` to GitHub Pages, a few minutes later. A failing commit is never
published: the site stays as it was until a later push passes. A red run in the Actions tab
keeps the test report for 14 days.

In the repo: **Settings → Pages → Build and deployment → Source: GitHub Actions.**

At Go-live the site moves to a Technion subdomain: CS IT points the subdomain at GitHub Pages,
then the custom domain is set in Settings → Pages and `url` in `site.json` changes to match.

## Project structure

```
src/
  _data/            the content (edit these): site.json (the site settings), members.json,
                    alumni.json, partners.json, publications.json, news.json, research.json,
                    projects.json
  _includes/
    layouts/        base.njk (the page shell), page.njk (the inner-page banner)
    partials/       header.njk, footer.njk
    components/     cards.njk (the card macros)
  assets/           css/styles.css, js/main.js, images/ (images/people/: Members' and
                    Alumni's photos; images/partners/: Partners' logos; images/research/:
                    the Research Areas' images; images/banners/: the inner pages' banner
                    photos; images/projects/: Student Projects' images; images/news/:
                    News items' images), projects/
                    (Student Projects' PDFs)
  *.njk             one file per page; research-area.njk makes one page per Research Area
eleventy.config.js  the Eleventy configuration and the content checks
tests/              check-site.js, site.spec.js, serve.js (serves _site/ for the spec)
```

## Feedback from the lab

Colleagues report problems and suggest ideas on GitHub's "New issue" page:

https://github.com/Technion-Atlas-Lab/technion-atlas-lab.github.io/issues/new/choose

Share this link with the lab directly, by email or chat. The public site never links to it, so
that issues come from the lab only.

The page offers two forms, "Report a problem" and "Suggest an idea". Each new issue is labelled
`needs-triage`, plus `bug` or `enhancement`. A blank issue cannot be opened. A colleague without
a GitHub account writes to the Lab mailbox instead.

A request to change or remove someone's personal information never belongs in an issue, because
issues are public. The page's third entry, "Change or remove your personal information", sends
such a request to the Lab mailbox. It opens the Contact page instead of an email, because GitHub
hides a contact link whose address is `mailto:`.

## Working on this site with Claude Code

This site is built to be maintained with a coding agent. Everything the agent uses is committed
here, so a new Maintainer gets the whole workflow by cloning the repo:

- `CLAUDE.md`: the agent's instructions for this repo: the workflow, when a change is done, and
  the rules.
- `GLOSSARY.md`: the lab's vocabulary (Member, Publication, Research Area, ...).
- `CODING_STANDARDS.md`: the standards for the code and the page text, such as no full stop at
  the end of a banner intro.
- `docs/adr/`: why the big decisions were made.
- `docs/agents/`: how agents use the issue tracker, triage labels and domain docs.
- `docs/research/adesnik-inventory.md`: the Adesnik Lab's site, the model for this site's
  architecture, design and behaviour.
- `.claude/skills/playwright-cli/`: comes from Playwright (installed by `npx playwright-cli install
  --skills`) and lets the agent open the site in a browser to see what a visitor sees.
- `.claude/settings.json`: enables the `mattpocock-skills` plugin. Claude Code offers to install
  it the first time you trust this folder.

The usual flow: an idea or issue → `/grill-with-docs` → `/to-spec` → `/to-tickets` → implement
each ticket (`/implement`) → review the change → push to `main`. Colleagues' bug reports and
ideas arrive as issues and go through `/triage`.

To work on several issues at once, start a Claude Code session per issue as usual. Each session
makes a git worktree of its own in `.claude/worktrees/` before its first edit. When its change is
done, it gives you a preview address and waits: you review the change there and ask for any fixes
in the same session. When you tell it to land the change, it pushes to `main`, deletes the
worktree and brings the main checkout up to date (`CLAUDE.md`, "Workflow").
