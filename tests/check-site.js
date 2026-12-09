// Reads the built site in _site/ and checks what a visitor would hit: every
// menu page exists with a title and one main heading, every internal link and
// #anchor leads somewhere, and no page loads anything from another site. Run
// by `npm test` after the build; it exits non-zero with one plain-English line
// per problem.
//
// It reads the HTML with regular expressions rather than a parser, to stay
// dependency-free; that holds because it reads only the site's own templates.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, sep } from 'node:path';

const OUTPUT = '_site';
// A stand-in origin for the site, to resolve its links against.
const ORIGIN = 'https://site.invalid';
const site = JSON.parse(readFileSync('src/_data/site.json', 'utf8'));
const problems = [];

// The built files of one kind, as paths under _site/ with forward slashes
// (`contact/index.html`), the way they appear in addresses.
function built(extension) {
  return readdirSync(OUTPUT, { recursive: true })
    .filter((file) => file.endsWith(extension))
    .map((file) => file.split(sep).join('/'));
}
const pages = built('.html');

// The file GitHub Pages serves for a site path (`/contact/` → contact/index.html),
// or null when there is none. Like GitHub Pages, it serves /contact as /contact/.
function fileFor(pathname) {
  const file = decodeURIComponent(pathname).replace(/^\//, '');
  const candidates = file === '' || file.endsWith('/') ? [`${file}index.html`] : [file, `${file}/index.html`];
  return candidates.find((candidate) => existsSync(join(OUTPUT, candidate))) ?? null;
}

function decodeEntities(text) {
  return text
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

function tagsOf(html) {
  const tags = [];
  for (const [, name, rest = ''] of html.matchAll(/<([a-zA-Z][\w-]*)(\s[^>]*)?>/g)) {
    const attrs = {};
    for (const [, attr, double, single, bare] of rest.matchAll(/([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g)) {
      attrs[attr.toLowerCase()] = decodeEntities(double ?? single ?? bare ?? '');
    }
    tags.push({ name: name.toLowerCase(), attrs });
  }
  return tags;
}

// Comments and inline script text are not markup; dropping them keeps the
// tag reader from seeing tags in them.
function markupOf(html) {
  return html.replace(/<!--[\s\S]*?-->/g, '').replace(/(<script\b[^>]*>)[\s\S]*?(<\/script>)/gi, '$1$2');
}

const idsByPage = new Map();
function idsOf(page) {
  if (!idsByPage.has(page)) {
    const tags = tagsOf(markupOf(readFileSync(join(OUTPUT, page), 'utf8')));
    idsByPage.set(page, new Set(tags.map((tag) => tag.attrs.id).filter(Boolean)));
  }
  return idsByPage.get(page);
}

function linksOf(tags) {
  return tags.filter((tag) => tag.name === 'a' && 'href' in tag.attrs).map((tag) => tag.attrs.href);
}

function cssUrlsOf(css) {
  return [...css.matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)\s]*))\s*\)|@import\s+["']([^"']+)["']/g)].map(
    ([, double, single, bare, imported]) => double ?? single ?? bare ?? imported,
  );
}

// Everything a browser would fetch for the page, not only what today's
// templates use, so a later page cannot slip in a third-party image or frame.
function loadsOf(tags, markup) {
  const urls = [];
  for (const { name, attrs } of tags) {
    if (name === 'link' && attrs.href && !/\b(canonical|alternate)\b/i.test(attrs.rel ?? '')) urls.push(attrs.href);
    if (attrs.src && name !== 'a') urls.push(attrs.src);
    if (attrs.srcset) urls.push(...attrs.srcset.split(',').map((candidate) => candidate.trim().split(/\s+/)[0]));
    if (attrs.poster) urls.push(attrs.poster);
    if (name === 'object' && attrs.data) urls.push(attrs.data);
    if (attrs.style) urls.push(...cssUrlsOf(attrs.style));
  }
  for (const [, css] of markup.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) urls.push(...cssUrlsOf(css));
  return urls.filter(Boolean);
}

// A load is checked like a link, but one from another site is a problem: a
// visit must never be shared with a third party.
function checkLoad(source, address, base) {
  const url = new URL(address, base);
  if (url.protocol === 'data:') return;
  if (url.origin !== ORIGIN) {
    problems.push(`${source} loads ${address} from another site; the site may load only its own files.`);
  } else if (!fileFor(url.pathname)) {
    problems.push(`${source} loads ${address}, but no such file was built.`);
  }
}

for (const stylesheet of built('.css')) {
  for (const address of cssUrlsOf(readFileSync(join(OUTPUT, stylesheet), 'utf8'))) {
    checkLoad(stylesheet, address, `${ORIGIN}/${stylesheet}`);
  }
}

if (!fileFor('/')) problems.push('Home was not built: src/index.njk must have "permalink: /".');
for (const item of site.menu) {
  if (!fileFor(item.url)) {
    problems.push(
      `src/_data/site.json: the menu item "${item.label}" leads to ${item.url}, but no page was built there. Its url must match a page's permalink.`,
    );
  }
}

for (const page of pages) {
  const html = readFileSync(join(OUTPUT, page), 'utf8');
  const markup = markupOf(html);
  const tags = tagsOf(markup);

  const title = markup.match(/<title>([^<]*)<\/title>/);
  if (!title || !title[1].trim()) problems.push(`${page} has no page title (<title>).`);
  const headings = tags.filter((tag) => tag.name === 'h1').length;
  if (headings !== 1) problems.push(`${page} has ${headings} main headings (<h1>); a page needs exactly one.`);

  for (const href of linksOf(tags)) {
    const url = new URL(href, `${ORIGIN}/${page}`);
    if (url.origin !== ORIGIN) continue; // another site, or mailto: and tel:
    const target = fileFor(url.pathname);
    if (!target) {
      problems.push(`${page}: the link to ${href} leads to no page.`);
    } else if (url.hash.length > 1 && target.endsWith('.html') && !idsOf(target).has(decodeURIComponent(url.hash.slice(1)))) {
      problems.push(`${page}: the link to ${href} leads to ${target}, which has no "${url.hash}" on it.`);
    }
  }

  for (const address of loadsOf(tags, markup)) checkLoad(page, address, `${ORIGIN}/${page}`);
}

// The same link in the header and the footer is one problem, not two.
const distinct = [...new Set(problems)];
if (distinct.length) {
  console.error(`The site check found ${distinct.length} problem(s):\n- ${distinct.join('\n- ')}`);
  process.exit(1);
}
console.log(`The site check passed: ${pages.length} pages.`);
