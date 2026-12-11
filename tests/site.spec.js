// Checks the built site in a browser, as a visitor would meet it. `npm test`
// builds _site/ first, and tests/serve.js serves it.
import { readFileSync, readdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';

// Text as a visitor reads it: runs of spaces and line breaks count as one space.
const squash = (text) => text.replace(/\s+/g, ' ').trim();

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

    await button.click();
    await page.getByRole('contentinfo').click({ position: { x: 5, y: 5 } });
    await expect(firstItem).toBeHidden();

    await button.click();
    const address = await firstItem.getAttribute('href');
    await firstItem.click();
    await expect(page).toHaveURL(address);
    await expect(menu.getByRole('link').first()).toBeHidden();
  });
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
      // Each row's place in the file: the longest title it contains, so a
      // title that begins another is not mistaken for it.
      const order = rows.map((row) => {
        const matches = entries.map((entry, index) => ({ index, title: squash(entry.title) })).filter(({ title }) => row.includes(title));
        return matches.sort((a, b) => b.title.length - a.title.length)[0]?.index;
      });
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

test('"Meet our alumni" on Lab Members leads to the Alumni page, which shows every Alumnus', async ({ page }) => {
  const { people } = JSON.parse(readFileSync('src/_data/alumni.json', 'utf8'));

  await page.goto('/lab-members/');
  await page.getByRole('main').getByRole('link', { name: 'Meet our alumni' }).click();

  await expect(page).toHaveURL('/alumni/');
  for (const alumnus of people) {
    await expect(page.getByRole('main').getByRole('heading', { name: alumnus.name, exact: true })).toBeVisible();
  }
});

// The News page, read against the data: it holds for any content.
test('the News page lists every News item newest first, each with its link and its related Publication', async ({ page }) => {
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
    if (item.link) await expect(shown.getByRole('heading').getByRole('link')).toHaveAttribute('href', item.link);
    // The related Publication is found by its title whatever its case or
    // spacing, and named as it is in publications.json, with its venue.
    if (item.publication) {
      const named = squash(item.publication).toLowerCase();
      const publication = allPublications.find((entry) => squash(entry.title).toLowerCase() === named);
      const text = squash(await shown.innerText());
      expect(text, `"${item.title}" names its Publication`).toContain(`${squash(publication.title)} — ${squash(publication.venue)}`);
    }
  }
});
