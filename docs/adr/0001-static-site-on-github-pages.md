# Static Eleventy site on GitHub Pages, built on the Adesnik Lab's architecture

The CS faculty hosts lab sites on its shared WordPress server, but ATLAS Lab's site is a static Eleventy site built from a public GitHub repo and served by GitHub Pages at a Technion subdomain through a DNS CNAME, the same setup CS IT runs for the TDK lab (`tdk.cs.technion.ac.il`). We chose it because there is no server, database or plugin to patch, a Maintainer working with a coding agent can keep it current, and hosting is free.

The site's architecture and design follow the Adesnik Lab's site (`hadesnik/adesnik-lab-website`, live at `adesnik.berkeley.edu`): one JSON file per collection, one stylesheet, one script, no schema validator, and a push to `main` that CI builds, tests and publishes. We first built on the TDK skeleton with one Markdown file per item, a schema validator, a large Playwright suite and pull requests gated by branch protection; for a lab site of about ten pages that grew to some 250 files that were hard to understand, so we restarted from a proven live site's minimal architecture and grow from there. That repo has no license; we take its architecture and design as inspiration and replace its content, palette, home animation and text with the lab's own, which the Maintainer judged needs no written permission.

## Consequences

- GitHub Pages cannot set HTTP response headers, so the site has no security headers; like TDK's, it has nothing for them to defend (no forms, embeds or third-party loads).
- Accessibility and privacy follow TDK: the footer links to the Technion-wide accessibility statement and privacy policy, there are no accessibility tests, and the Technion's teams review the finished site at Content approval.
- The content is checked in the build, not by a schema validator: a few plain checks in `eleventy.config.js` stop it with a line naming the data file, the item and the problem when a required field is empty, a file the content names is missing or a reference leads nowhere (#123). So a content mistake is never published, and the Maintainer can fix it without reading code.
- A new dependency, build step or file type needs the Maintainer's approval, so the repo does not grow back.
