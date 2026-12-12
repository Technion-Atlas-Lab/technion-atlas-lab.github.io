# Coding standards

The standards for this site's code and page text, each with its reason, so you can tell when it
bends.

## Code

- **Comments explain why, not what**: the code already says what it does; the reason is what the
  next reader lacks.
- **Names and messages use the terms in `GLOSSARY.md`**, so the code and the site speak the lab's
  language. A new term goes into `GLOSSARY.md` in the same commit.
- **A content-check error names the data file, the item and the problem in plain English**, so the
  Maintainer can fix content without reading code.

## Page text

The page text uses the terms in `GLOSSARY.md`, capitalized as ordinary English writing does. The
glossary, the code, the README and the build's messages capitalize the terms to mark them as
terms; a page that did so would read oddly to a visitor.

- **Headings and buttons** are in title case: every word capitalized except short ones such as
  "with", "of" and "and" ("Lab Members", "Collaborating with", "Explore Our Research"). The site's
  name, "ATLAS Lab", is a heading wherever it stands alone, such as in the top bar or the browser
  tab. The menu, and a link that names a page ("← Lab Members"), read like the heading of the page
  they open.
- **Sentences** write the lab's terms in lowercase ("contact the listed project supervisor"). ATLAS
  keeps its capitals, even before "lab" ("the ATLAS lab").
- **Labels**, such as the line above a page's title or a link, are capitalized only at the start
  ("Research area", "Meet our alumni", "Project supervisor:"). A Member's role under their name,
  and an Alumnus's position, are capitalized as a job title is ("PhD Student", "Lab Director").
- **Names** keep their capitals: people, the Technion and its Taub Faculty of Computer Science.
- **A banner intro ends without a full stop.** The `intro` under a page's title in its banner is
  a subheading, and a subheading, like a heading, takes no full stop at its end: "Meet our
  team", not "Meet our team.". A full stop between two sentences inside the intro stays: "There
  is no page at this address. It may have moved, or the address may have a typo".
- **Page text is short, in the lab's own voice ("we", "our"), and tells a visitor only what they
  don't already know or can't see elsewhere on the site**: "the Technion" needs no "in Haifa", and
  the PI needs no naming where Lab Members shows them. A visitor skims, and a detail they already
  have crowds out one they need.
- **Page text the ticket doesn't give is offered as a numbered decision**, with a draft. The
  Maintainer rewrote most of the intros that sessions wrote without asking.
