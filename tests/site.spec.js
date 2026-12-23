// Checks the built site in a browser, as a visitor would meet it. `npm test`
// builds _site/ first, and tests/serve.js serves it.
import { readFileSync, readdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';

// Text as a visitor reads it: runs of spaces and line breaks count as one space.
const squash = (text) => text.replace(/\s+/g, ' ').trim();

// Each row's place in `entries`, a list from the data: the longest title the
// row contains, so a title that begins another is not mistaken for it.
const placesIn = (entries, rows) =>
  rows.map((row) => {
    const matches = entries.map((entry, index) => ({ index, title: squash(entry.title) })).filter(({ title }) => row.includes(title));
    return matches.sort((a, b) => b.title.length - a.title.length)[0]?.index;
  });

test.use({ baseURL: `http://localhost:${process.env.SITE_PORT}` });

// Every built page, as the address a visitor opens (`/contact/`).
const pages = readdirSync('_site', { recursive: true })
  .map((file) => file.split('\\').join('/'))
  .filter((file) => file.endsWith('.html'))
  .map((file) => `/${file.replace(/(^|\/)index\.html$/, '$1')}`);

for (const width of [390, 768, 1024, 1280]) {
  test.describe(`at ${width} px wide`, () => {
    test.use({ viewport: { width, height: 900 } });

    for (const path of pages) {
      test(`${path} loads with no errors and no sideways scroll`, async ({ page }) => {
        const errors = [];
        page.on('console', (message) => {
          if (message.type() === 'error') errors.push(message.text());
        });
        page.on('pageerror', (error) => errors.push(error.message));

        await page.goto(path);
        await page.waitForLoadState('load');

        expect(errors, 'console errors').toEqual([]);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow, 'pixels the page is wider than the window').toBeLessThanOrEqual(0);
      });
    }
  });
}

test.describe('the menu on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('opens and closes with the Menu button, a tap outside and a followed link', async ({ page }) => {
    await page.goto('/');
    const button = page.getByRole('button', { name: 'Menu' });
    const menu = page.getByRole('navigation', { name: 'Primary' });
    const firstItem = menu.getByRole('link').first();

    await expect(button).toHaveAttribute('aria-expanded', 'false');
    await expect(firstItem).toBeHidden();

    await button.click();
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    await expect(firstItem).toBeVisible();

    await button.click();
    await expect(firstItem).toBeHidden();

    // The footer's bottom corner: on a phone the footer is nearly a screen
    // tall, so its top sits under the sticky header once it is scrolled to.
    await button.click();
    const footer = page.getByRole('contentinfo');
    const { height } = await footer.boundingBox();
    await footer.click({ position: { x: 5, y: height - 5 } });
    await expect(firstItem).toBeHidden();

    await button.click();
    const address = await firstItem.getAttribute('href');
    await firstItem.click();
    await expect(page).toHaveURL(address);
    await expect(menu.getByRole('link').first()).toBeHidden();
  });

  // Tab past the open menu would otherwise move focus to links the menu covers.
  test('closes when keyboard focus moves on past it, and stays open while focus is in it or on its button', async ({ page }) => {
    await page.goto('/');
    const button = page.getByRole('button', { name: 'Menu' });
    const menu = page.getByRole('navigation', { name: 'Primary' });
    const links = menu.getByRole('link');

    await button.click();
    await links.first().focus();
    await page.keyboard.press('Shift+Tab');
    await expect(button, 'focus back on the Menu button').toBeFocused();
    await expect(button).toHaveAttribute('aria-expanded', 'true');

    await links.last().focus();
    await page.keyboard.press('Tab');
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    await expect(links.first()).toBeHidden();
  });

  // A phone held sideways is shorter than the open menu.
  test('scrolls on its own on a short screen, so its last link can be reached', async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    await page.goto('/');
    await page.getByRole('button', { name: 'Menu' }).click();
    const last = page.getByRole('navigation', { name: 'Primary' }).getByRole('link').last();
    await last.scrollIntoViewIfNeeded();
    await expect(last).toBeInViewport({ ratio: 1 });
  });
});

test("the header's logo is drawn on a transparent ground", async ({ page }) => {
  await page.goto('/');
  // decode() fails unless the browser can draw the file, as it can't when
  // the server sends it with the wrong type.
  const logo = await page.locator('.brand__logo').evaluate(async (image) => {
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const context = canvas.getContext('2d');
    context.drawImage(image, 0, 0);
    return { width: image.naturalWidth, cornerAlpha: context.getImageData(0, 0, 1, 1).data[3] };
  });
  expect(logo.width, "the logo's drawn width").toBeGreaterThan(0);
  expect(logo.cornerAlpha, "the opacity of the logo's top-left corner").toBe(0);
});

// The Publications page, read against the data: it holds for any content.
test.describe('the Publications page', () => {
  const publications = JSON.parse(readFileSync('src/_data/publications.json', 'utf8'));
  const lists = ['preprints', 'published'].filter((list) => publications[list].length);

  test('lists Preprints, then Published, each newest year first and in file order within a year', async ({ page }) => {
    await page.goto('/publications/');

    const sections = await page.locator('#preprints, #published').evaluateAll((found) => found.map((section) => section.id));
    expect(sections, 'the sections, in page order').toEqual(lists);

    for (const list of lists) {
      const entries = publications[list];
      const rows = (await page.locator(`#${list}`).getByRole('listitem').allInnerTexts()).map(squash);
      const order = placesIn(entries, rows);
      expect([...order].sort((a, b) => a - b), `each of ${list} listed once`).toEqual(entries.map((_, index) => index));
      for (let i = 1; i < order.length; i++) {
        const [before, after] = [entries[order[i - 1]], entries[order[i]]];
        expect(before.year, `${list}: "${before.title}" comes before "${after.title}"`).toBeGreaterThanOrEqual(after.year);
        if (before.year === after.year) expect(order[i - 1], `${list}: file order within ${after.year}`).toBeLessThan(order[i]);
      }
    }
  });

  test('the search narrows the list as you type, hides empty sections and counts the matches', async ({ page }) => {
    const total = lists.reduce((sum, list) => sum + publications[list].length, 0);
    await page.goto('/publications/');
    const search = page.getByRole('searchbox');
    const count = page.getByRole('status');
    const rows = page.getByRole('main').getByRole('listitem');

    // A search for one Publication's title finds it, and every row still
    // shown has each word typed, in any case.
    const wanted = publications[lists.at(-1)][0];
    await search.fill(wanted.title.toUpperCase());
    await expect(rows.filter({ hasText: wanted.title }).first()).toBeVisible();
    const shown = rows.filter({ visible: true });
    for (const text of await shown.allInnerTexts()) {
      for (const word of squash(wanted.title).toLowerCase().split(' ')) expect(text.toLowerCase()).toContain(word);
    }
    await expect(count).toHaveText(new RegExp(`\\b${await shown.count()} of ${total}\\b`));
    for (const list of lists) {
      const matches = await page.locator(`#${list}`).getByRole('listitem').filter({ visible: true }).count();
      await expect(page.locator(`#${list}`), `${list} is shown only while it has a match`).toBeVisible({ visible: matches > 0 });
    }

    await search.fill('no publication has this in it');
    await expect(rows.filter({ visible: true })).toHaveCount(0);
    for (const list of lists) await expect(page.locator(`#${list}`)).toBeHidden();
    await expect(count).toHaveText(new RegExp(`\\b0 of ${total}\\b`));

    await search.fill('');
    await expect(rows.filter({ visible: true })).toHaveCount(total);
  });
});

// The DOI, arXiv and PDF links a Publication shows, in that order: the only
// ways to the paper, as its title is never a link.
const paperLinks = (publication) =>
  [publication.doi && `https://doi.org/${publication.doi}`, publication.arxiv && `https://arxiv.org/abs/${publication.arxiv}`, publication.pdf].filter(Boolean);

test.describe('a Publication leads to its paper only by its DOI, arXiv and PDF links', () => {
  const publications = JSON.parse(readFileSync('src/_data/publications.json', 'utf8'));
  const all = [...publications.preprints, ...publications.published];

  // By where a title stands, not by its text: a News item's linked title may
  // well be its paper's title.
  test('no page links a Publication\'s title', async ({ page }) => {
    for (const path of pages) {
      await page.goto(path);
      await expect(page.locator('.pub__title a, a .pub__title, cite a, a cite'), `no Publication's title on ${path} is a link`).toHaveCount(0);
    }
  });

  test('each row on Publications has its DOI, arXiv and PDF links', async ({ page }) => {
    await page.goto('/publications/');
    for (const publication of all) {
      const row = page.getByRole('main').getByRole('listitem').filter({ has: page.getByText(squash(publication.title), { exact: true }) });
      const links = await row.locator('.pub__links a').evaluateAll((anchors) => anchors.map((anchor) => anchor.getAttribute('href')));
      expect(links, `"${publication.title}"`).toEqual(paperLinks(publication));
    }
  });
});

// The Research Areas, read against the data: an area is on the site only
// while a Publication lists it, and its page lists exactly those Publications.
test.describe('the Research Areas', () => {
  const { areas } = JSON.parse(readFileSync('src/_data/research.json', 'utf8'));
  const publications = JSON.parse(readFileSync('src/_data/publications.json', 'utf8'));
  const all = [...publications.preprints, ...publications.published];
  const publicationsListing = (area) => all.filter((publication) => (publication.researchAreas ?? []).includes(area.id));
  const squash = (text) => text.replace(/\s+/g, ' ').trim();

  test('each Research Area page lists exactly the Publications that list that area', async ({ page }) => {
    for (const area of areas) {
      const response = await page.goto(`/research/${area.id}/`);
      if (!publicationsListing(area).length) {
        expect(response.status(), `${area.id}, which no Publication lists, has no page`).toBe(404);
        continue;
      }
      expect(response.status(), `${area.id} has a page`).toBe(200);
      const titles = await page.getByRole('main').locator('.pub__title').allInnerTexts();
      expect(titles.map(squash).sort(), `the Publications on ${area.id}`).toEqual(publicationsListing(area).map((publication) => squash(publication.title)).sort());
    }
  });

  test('a Publication with two Research Areas appears on both areas\' pages', async ({ page }) => {
    const twoAreas = all.find((publication) => publication.researchAreas?.length >= 2);
    test.skip(!twoAreas, 'no Publication lists two Research Areas');
    for (const id of twoAreas.researchAreas) {
      await page.goto(`/research/${id}/`);
      await expect(page.getByRole('main').locator('.pub__title').getByText(squash(twoAreas.title), { exact: true })).toBeVisible();
    }
  });

  // On an area's page, as in Home's Recent Work, a Publication's title is no
  // link and its Research Areas are not repeated: its DOI, arXiv and PDF
  // links are the ways to the paper.
  test('each Research Area page leads to a Publication only by its DOI, arXiv and PDF links', async ({ page }) => {
    for (const area of areas.filter((area) => publicationsListing(area).length)) {
      await page.goto(`/research/${area.id}/`);
      const main = page.getByRole('main');
      await expect(main.locator('.pub__title a'), `no title on ${area.id} is a link`).toHaveCount(0);
      await expect(main.locator('.pub a[href^="/research/"]'), `no Publication on ${area.id} lists its Research Areas`).toHaveCount(0);
      for (const publication of publicationsListing(area)) {
        const row = main.getByRole('listitem').filter({ has: page.getByText(squash(publication.title), { exact: true }) });
        const expected = [
          publication.doi && `https://doi.org/${publication.doi}`,
          publication.arxiv && `https://arxiv.org/abs/${publication.arxiv}`,
          publication.pdf,
        ].filter(Boolean);
        const links = await row.locator('.pub__links a').evaluateAll((anchors) => anchors.map((anchor) => anchor.getAttribute('href')));
        expect(links, `"${publication.title}" on ${area.id}`).toEqual(expected);
      }
    }
  });

  test('Research shows each Research Area a Publication lists, leading to its page', async ({ page }) => {
    await page.goto('/research/');
    const titles = page.getByRole('main').getByRole('heading', { level: 3 });
    const shown = areas.filter((area) => publicationsListing(area).length);
    test.skip(!shown.length, 'no Publication lists a Research Area');
    expect((await titles.allInnerTexts()).map(squash), 'the Research Areas, in the order of research.json').toEqual(shown.map((area) => squash(area.title)));

    await page.getByRole('main').getByRole('link', { name: squash(shown[0].title), exact: true }).click();
    await expect(page).toHaveURL(`/research/${shown[0].id}/`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(squash(shown[0].title));
  });

  test('each Publication row links to its Research Areas\' pages', async ({ page }) => {
    await page.goto('/publications/');
    for (const publication of all) {
      // The row whose title is exactly this one, so a title inside another is not mistaken for it.
      const row = page.getByRole('main').getByRole('listitem').filter({ has: page.getByText(squash(publication.title), { exact: true }) });
      const expected = areas.filter((area) => publication.researchAreas?.includes(area.id));
      for (const area of expected) {
        await expect(row.getByRole('link', { name: squash(area.title), exact: true }), `"${publication.title}" links to ${area.id}`).toHaveAttribute('href', `/research/${area.id}/`);
      }
      const areaLinks = row.locator('a[href^="/research/"]');
      await expect(areaLinks, `"${publication.title}" links to its Research Areas only`).toHaveCount(expected.length);
    }
  });
});

// A student follows a Project Supervisor's name to their card to find their
// email, so every name on Projects must land on the right card.
test('each Project Supervisor on Projects links to that Member\'s card on Lab Members', async ({ page }) => {
  const projects = JSON.parse(readFileSync('src/_data/projects.json', 'utf8'));
  const { groups } = JSON.parse(readFileSync('src/_data/members.json', 'utf8'));
  const members = new Map(groups.flatMap((group) => group.people).map((member) => [member.id, member]));

  for (const project of projects) {
    for (const id of project.projectSupervisors) {
      const { name } = members.get(id);
      await page.goto('/projects/');
      const studentProject = page
        .getByRole('main')
        .getByRole('article')
        .filter({ has: page.getByRole('heading', { name: project.title, exact: true }) });
      await studentProject.getByRole('link', { name, exact: true }).click();

      await expect(page).toHaveURL(`/lab-members/#${id}`);
      const card = page.locator(':target');
      await expect(card.getByRole('heading', { name, exact: true }), `the card ${name}'s link lands on`).toBeVisible();
      await expect(card, `${name}'s card, in view`).toBeInViewport();
    }
  }
});

// A student looks a Project Course up in the Technion's systems by its
// number, and enrolls there, so its card gives the number and leads nowhere.
// The Proposed Projects follow, then the Past Projects, which students have
// already done, so they name no Project Supervisor.
test('Projects lists the Project Courses, each with its course number and no link, then the Proposed Projects, then the Past Projects', async ({ page }) => {
  const read = (file) => JSON.parse(readFileSync(`src/_data/${file}.json`, 'utf8'));
  const [projectCourses, projects, pastProjects] = ['projectCourses', 'projects', 'pastProjects'].map(read);

  await page.goto('/projects/');
  const main = page.getByRole('main');
  const groups = [
    ['Project Courses', projectCourses],
    ['Proposed Projects', projects],
    ['Past Projects', pastProjects],
  ].filter(([, entries]) => entries.length);
  await expect(main.getByRole('heading', { level: 2 })).toHaveText(groups.map(([heading]) => heading));

  for (const [heading, entries] of groups) {
    const cards = main.locator('.projects-group').filter({ has: page.getByRole('heading', { level: 2, name: heading }) }).getByRole('article');
    await expect(cards, `the cards under ${heading}`).toHaveCount(entries.length);
    for (const [index, entry] of entries.entries()) {
      await expect(cards.nth(index).getByRole('heading', { level: 3 })).toHaveText(entry.title);
      if (heading === 'Past Projects') await expect(cards.nth(index), `"${entry.title}" names no Project Supervisor`).not.toContainText('supervisor');
    }
  }
  const courses = main.getByRole('article').filter({ hasText: 'Course number:' });
  for (const [index, course] of projectCourses.entries()) {
    const card = courses.nth(index);
    await expect(card, `"${course.title}" gives its course number`).toContainText(`Course number: ${course.number}`);
    await expect(card.getByRole('link'), `"${course.title}" leads nowhere`).toHaveCount(0);
  }
});

test('"Meet our alumni" on Lab Members leads to the Alumni page, which shows every Alumnus', async ({ page }) => {
  const { people } = JSON.parse(readFileSync('src/_data/alumni.json', 'utf8'));

  await page.goto('/lab-members/');
  await page.getByRole('main').getByRole('link', { name: 'Meet our alumni' }).click();

  await expect(page).toHaveURL('/alumni/');
  for (const alumnus of people) {
    await expect(page.getByRole('main').getByRole('heading', { name: alumnus.name, exact: true })).toBeVisible();
  }
});

// A News item's date as the News page writes it: "2026-03-14" is "14 March
// 2026", and "2025-10", a News item dated by month only, is "October 2025".
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const dateInWords = (date) => {
  const [year, month, day] = date.split('-');
  return [day && Number(day), MONTHS[Number(month) - 1], year].filter(Boolean).join(' ');
};

// The News page, read against the data: it holds for any content.
test('the News page lists every News item newest first, each with its date, its link and its related Publication', async ({ page }) => {
  const news = JSON.parse(readFileSync('src/_data/news.json', 'utf8'));
  const publications = JSON.parse(readFileSync('src/_data/publications.json', 'utf8'));
  const allPublications = [...publications.preprints, ...publications.published];

  await page.goto('/news/');
  const items = page.getByRole('main').getByRole('listitem');
  const titles = (await items.getByRole('heading').allInnerTexts()).map(squash);
  const order = titles.map((title) => news.findIndex((item) => squash(item.title) === title));
  expect([...order].sort((a, b) => a - b), 'each News item listed once').toEqual(news.map((_, index) => index));

  for (let i = 1; i < order.length; i++) {
    const [before, after] = [news[order[i - 1]], news[order[i]]];
    expect(before.date >= after.date, `"${before.title}" (${before.date}) comes before "${after.title}" (${after.date})`).toBe(true);
    if (before.date === after.date) expect(order[i - 1], `file order within ${after.date}`).toBeLessThan(order[i]);
  }

  for (const [place, index] of order.entries()) {
    const item = news[index];
    const shown = items.nth(place);
    const time = shown.locator('time');
    await expect(time, `"${item.title}" keeps its date as written`).toHaveAttribute('datetime', item.date);
    await expect(time, `"${item.title}" shows its date in words`).toHaveText(dateInWords(item.date));
    if (item.link) await expect(shown.getByRole('heading').getByRole('link')).toHaveAttribute('href', item.link);
    if (item.image) await expect(shown.locator('img'), `"${item.title}" shows its image`).toHaveAttribute('src', item.image);
    // The related Publication is found by its title whatever its case or
    // spacing, and named as it is in publications.json, with its venue.
    if (item.publication) {
      const named = squash(item.publication).toLowerCase();
      const publication = allPublications.find((entry) => squash(entry.title).toLowerCase() === named);
      const text = squash(await shown.innerText());
      expect(text, `"${item.title}" names its Publication`).toContain(`${squash(publication.title)} — ${squash(publication.venue)}`);
      const links = await shown.locator('.pub__links a').evaluateAll((anchors) => anchors.map((anchor) => anchor.getAttribute('href')));
      expect(links, `"${item.title}" leads to its Publication by its DOI, arXiv and PDF links`).toEqual(paperLinks(publication));
    }
  }
});

// The pages whose settings name a banner photo, read from the front matter
// of the page files in src/, so the test follows whichever pages have one.
const bannerPages = readdirSync('src')
  .filter((file) => file.endsWith('.njk'))
  .map((file) => readFileSync(`src/${file}`, 'utf8').match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? '')
  .map((settings) => ({
    path: settings.match(/^permalink:\s*["']?([^"'\s#]+)/m)?.[1],
    photo: settings.match(/^bannerPhoto:\s*["']?([^"'\s#]+)/m)?.[1],
  }))
  .filter(({ path, photo }) => path && photo)
  // A Research Area's page shows the area's own banner photo, or Research's
  // when it names none, and only the areas a Publication lists have a page.
  .concat(researchAreaBanners());

function researchAreaBanners() {
  const { areas } = JSON.parse(readFileSync('src/_data/research.json', 'utf8'));
  const publications = JSON.parse(readFileSync('src/_data/publications.json', 'utf8'));
  const all = [...publications.preprints, ...publications.published];
  return areas
    .filter((area) => all.some((publication) => publication.researchAreas?.includes(area.id)))
    .map((area) => ({ path: `/research/${area.id}/`, photo: area.bannerPhoto || '/assets/images/banners/chip-die.jpg' }));
}

// How far a page's title and its banner photo move up the window when the
// visitor scrolls down by `distance` pixels. The header shrinks as the page
// scrolls, so the moves are compared to within a pixel or two.
async function scrollMoves(page, photo, distance) {
  const title = page.getByRole('heading', { level: 1 });
  const tops = async () => [(await title.boundingBox()).y, (await photo.boundingBox()).y];
  const [titleBefore, photoBefore] = await tops();
  await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), distance);
  // The parallax moves the photo on the next animation frame.
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  const [titleAfter, photoAfter] = await tops();
  return { title: titleBefore - titleAfter, photo: photoBefore - photoAfter };
}

test.describe('a banner photo', () => {
  // A site without banner photos is fine, so this is skipped, not failed.
  if (!bannerPages.length) test.skip('no page names a bannerPhoto, so no banner photo is checked', () => {});

  for (const { path, photo } of bannerPages) {
    test(`on ${path} scrolls more slowly than the page on a wide screen`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto(path);
      const image = page.locator(`img[src="${photo}"]`);
      await expect(image).toBeVisible();
      const moved = await scrollMoves(page, image, 200);
      expect(Math.abs(moved.title - 200), 'pixels between how far the title and the page move').toBeLessThan(2);
      expect(moved.photo, 'the photo moves, but less than the page').toBeGreaterThan(0);
      expect(moved.photo, 'the photo moves, but less than the page').toBeLessThan(moved.title * 0.8);
    });

    test(`on ${path} scrolls with the page on a phone`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(path);
      const image = page.locator(`img[src="${photo}"]`);
      await expect(image).toBeVisible();
      const moved = await scrollMoves(page, image, 150);
      expect(Math.abs(moved.photo - moved.title), 'pixels between how far the photo and the title move').toBeLessThan(2);
    });

    test(`on ${path} scrolls with the page when the system asks for reduced motion`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto(path);
      const image = page.locator(`img[src="${photo}"]`);
      await expect(image).toBeVisible();
      const moved = await scrollMoves(page, image, 200);
      expect(Math.abs(moved.photo - moved.title), 'pixels between how far the photo and the title move').toBeLessThan(2);
    });
  }
});

// Home, read against the data: it holds for any content.
test.describe('Home', () => {
  const { areas } = JSON.parse(readFileSync('src/_data/research.json', 'utf8'));
  const publications = JSON.parse(readFileSync('src/_data/publications.json', 'utf8'));
  const all = [...publications.preprints, ...publications.published];

  test("the banner's buttons lead to Research, then Positions", async ({ page }) => {
    for (const [place, address] of ['/research/', '/positions/'].entries()) {
      await page.goto('/');
      const banner = page.getByRole('main').locator('section').filter({ has: page.getByRole('heading', { level: 1 }) });
      const links = banner.getByRole('link');
      await expect(links, 'links in the banner').toHaveCount(2);
      await links.nth(place).click();
      await expect(page).toHaveURL(address);
    }
  });

  test('ends with the join-us band, whose button leads to Positions', async ({ page }) => {
    await page.goto('/');
    const band = page.getByRole('main').locator('section').last();
    await expect(band.getByRole('heading', { level: 2 })).toHaveText('Interested in Joining the Lab?');
    await band.getByRole('link').click();
    await expect(page).toHaveURL('/positions/');
  });

  test('shows a card for each Research Area a Publication lists, leading to its page', async ({ page }) => {
    const shown = areas.filter((area) => all.some((publication) => publication.researchAreas?.includes(area.id)));
    test.skip(!shown.length, 'no Publication lists a Research Area');
    await page.goto('/');
    const main = page.getByRole('main');
    const band = main.locator('section').filter({ has: page.getByRole('heading', { level: 2, name: 'Our Research Areas' }) });
    const titles = (await band.getByRole('heading', { level: 3 }).allInnerTexts()).map(squash);
    expect(titles, 'the Research Areas, in the order of research.json').toEqual(shown.map((area) => squash(area.title)));
    for (const area of shown) {
      await expect(main.getByRole('link', { name: squash(area.title), exact: true }), `${area.id}'s card`).toHaveAttribute('href', `/research/${area.id}/`);
    }
  });

  test("a click on a Research Area card's image or summary opens the area's page", async ({ page }) => {
    const area = areas.find((area) => all.some((publication) => publication.researchAreas?.includes(area.id)));
    test.skip(!area, 'no Publication lists a Research Area');
    for (const part of ['.research-card__media', '.research-card__body p']) {
      await page.goto('/');
      const box = page.locator('.research-card').first().locator(part);
      await box.scrollIntoViewIfNeeded();
      // Forced, as the title's link covers the part and takes the click.
      await box.click({ force: true });
      await expect(page, part).toHaveURL(new RegExp(`/research/${area.id}/$`));
    }
  });

  test('shows the latest four published Publications, never a Preprint, then leads to Publications', async ({ page }) => {
    const { published } = publications;
    test.skip(!published.length, 'no Publication is published');
    await page.goto('/');
    const main = page.getByRole('main');
    const band = main.locator('section').filter({ has: page.getByRole('heading', { level: 2, name: 'Recent Work' }) });
    const rows = (await band.getByRole('listitem').allInnerTexts()).map(squash);
    expect(rows.length, 'rows').toBe(Math.min(4, published.length));
    const order = placesIn(published, rows);
    for (const [place, index] of order.entries()) {
      expect(index, `row ${place + 1} is a published Publication: "${rows[place]}"`).toBeDefined();
      const { year, title, authors, venue } = published[index];
      for (const part of [String(year), title, authors, venue]) expect(rows[place], `"${title}" shows ${part}`).toContain(squash(part));
    }
    // Newest year first, in file order within a year, and none left out is newer.
    const comesBefore = (a, b) => published[a].year > published[b].year || (published[a].year === published[b].year && a < b);
    for (let i = 1; i < order.length; i++) expect(comesBefore(order[i - 1], order[i]), `row ${i} comes before row ${i + 1}`).toBe(true);
    for (const [index, { title }] of published.entries()) {
      if (!order.includes(index)) expect(comesBefore(order.at(-1), index), `"${title}" is older than every row shown`).toBe(true);
    }

    await main.locator('a[href="/publications/"]').click();
    await expect(page).toHaveURL('/publications/');
  });

  // A visitor reaches the paper through a row's DOI, arXiv and PDF links, as
  // on Publications; the title itself is no link.
  test('each Recent Work row links to its paper by DOI, arXiv and PDF only, not by its title', async ({ page }) => {
    const shown = [...publications.published].sort((a, b) => b.year - a.year).slice(0, 4);
    test.skip(!shown.length, 'no Publication is published');
    await page.goto('/');
    for (const publication of shown) {
      const row = page.getByRole('main').getByRole('listitem').filter({ has: page.getByText(squash(publication.title), { exact: true }) });
      const expected = [
        publication.doi && ['DOI', `https://doi.org/${publication.doi}`],
        publication.arxiv && ['arXiv', `https://arxiv.org/abs/${publication.arxiv}`],
        publication.pdf && ['PDF', publication.pdf],
      ].filter(Boolean);
      const links = row.getByRole('link');
      await expect(links, `"${publication.title}"'s links`).toHaveCount(expected.length);
      for (const [place, [label, address]] of expected.entries()) {
        await expect(links.nth(place), `"${publication.title}"'s ${label} link`).toHaveText(label);
        await expect(links.nth(place), `"${publication.title}"'s ${label} link`).toHaveAttribute('href', address);
      }
    }
  });
});

// Home's Upcoming Events band, read against news.json and the date. The build
// takes today's date in Israel, where the lab is, so the browser does too.
test.describe("Home's Upcoming Events band", () => {
  test.use({ timezoneId: 'Asia/Jerusalem' });
  const events = JSON.parse(readFileSync('src/_data/news.json', 'utf8')).filter((item) => item.type === 'event');
  // An Event is still to come on its day and before it, or, dated by its
  // month alone, until that month ends.
  const toCome = (day) =>
    events.filter((event) => event.date >= day.slice(0, event.date.length)).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem' }).format(new Date());
  const band = (page) => page.locator('[data-upcoming-events]');

  test('lists the Events still to come, soonest first, each leading to its News item on News', async ({ page }) => {
    const upcoming = toCome(today);
    await page.goto('/');
    if (!upcoming.length) {
      await expect(band(page), 'no band without an Event to come').toHaveCount(0);
      return;
    }
    await expect(band(page).getByRole('listitem').getByRole('link')).toHaveText(upcoming.map((event) => squash(event.title)));

    for (const event of upcoming) {
      await page.goto('/');
      await band(page).getByRole('link', { name: squash(event.title), exact: true }).click();
      await expect(page).toHaveURL(/\/news\/#.+/);
      const item = page.locator(':target');
      await expect(item.getByRole('heading', { name: squash(event.title), exact: true }), `"${event.title}" on News`).toBeVisible();
      await expect(item, `"${event.title}", in view`).toBeInViewport();
    }
  });

  // The site is rebuilt only on a push, so the page itself takes out an Event
  // whose date has passed since the build.
  test('an Event leaves the band the day after its date, and the band leaves with the last one', async ({ page }) => {
    const upcoming = toCome(today);
    test.skip(!upcoming.length, 'no Event is still to come');
    // The day after an Event: the next day, or, after one dated by its month,
    // the first of the next month.
    const dayAfter = (date) => {
      const [year, month, day] = date.split('-').map(Number);
      return (day ? new Date(Date.UTC(year, month - 1, day + 1)) : new Date(Date.UTC(year, month, 1))).toISOString().slice(0, 10);
    };
    for (const day of [...new Set(upcoming.map((event) => dayAfter(event.date)))]) {
      await page.clock.setFixedTime(new Date(`${day}T12:00:00+02:00`));
      await page.goto('/');
      const left = toCome(day);
      if (left.length) {
        await expect(band(page).getByRole('listitem').getByRole('link'), `the band on ${day}`).toHaveText(left.map((event) => squash(event.title)));
      } else {
        await expect(band(page), `no band on ${day}, after the last Event`).toHaveCount(0);
      }
    }
  });
});

test.describe("the agent network behind Home's banner", () => {
  // Every shape of the network as drawn at this moment, so any motion changes it.
  const drawing = (network) => network.evaluate((svg) => svg.innerHTML);
  // A still network looks the same over this long; a moving one would not.
  const STILL_FOR = 1000;

  test('moves while the banner is in view', async ({ page }) => {
    await page.goto('/');
    const network = page.locator('#agent-network');
    await expect(network).toBeInViewport();
    const before = await drawing(network);
    await expect.poll(() => drawing(network), 'the network a moment later').not.toEqual(before);
  });

  test('stops while the banner is scrolled out of view, and moves again when it returns', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 600 });
    await page.goto('/');
    const network = page.locator('#agent-network');

    await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
    await expect(network).not.toBeInViewport();
    // A frame already under way may still be drawn.
    await page.waitForTimeout(200);
    const away = await drawing(network);
    await page.waitForTimeout(STILL_FOR);
    expect(await drawing(network), 'the network while out of view').toEqual(away);

    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await expect(network).toBeInViewport();
    const back = await drawing(network);
    await expect.poll(() => drawing(network), 'the network once back in view').not.toEqual(back);
  });

  test('stands still once the system asks for reduced motion during a visit', async ({ page }) => {
    await page.goto('/');
    const network = page.locator('#agent-network');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    // A frame already under way may still be drawn.
    await page.waitForTimeout(200);
    const still = await drawing(network);
    await page.waitForTimeout(STILL_FOR);
    expect(await drawing(network), 'the network a second later').toEqual(still);
  });

  test('lights up the agent under the mouse until the mouse moves away', async ({ page }) => {
    await page.goto('/');
    const network = page.locator('#agent-network');
    // An agent in view and clear of the banner's text, where a visitor can point at it.
    const agents = network.locator('[data-agent]');
    const spot = await agents.evaluateAll((all) => {
      const hero = document.getElementById('agent-network').parentElement;
      for (const [index, agent] of all.entries()) {
        const box = agent.getBoundingClientRect();
        const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
        if (y > 120 && y < innerHeight - 40 && x > 40 && x < innerWidth - 40 && document.elementFromPoint(x, y) === hero) {
          return { index, x, y };
        }
      }
      return null;
    });
    expect(spot, 'an agent clear of the text').not.toBeNull();
    const agent = agents.nth(spot.index);
    const size = async () => (await agent.boundingBox()).width;
    const resting = await size();

    await page.mouse.move(spot.x, spot.y);
    await expect.poll(size, 'the agent under the mouse').toBeGreaterThan(resting * 1.2);

    await page.mouse.move(5, 300);
    await expect.poll(size, 'the agent once the mouse has left').toBeLessThan(resting * 1.05);
  });

  test('is a still frame when the system asks for reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const network = page.locator('#agent-network');
    const still = await drawing(network);
    expect(still, 'the network is drawn').not.toEqual('');
    await page.waitForTimeout(STILL_FOR);
    expect(await drawing(network), 'the network a second later').toEqual(still);
  });
});
