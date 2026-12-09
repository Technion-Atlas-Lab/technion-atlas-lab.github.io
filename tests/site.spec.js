// Checks the built site in a browser, as a visitor would meet it. `npm test`
// builds _site/ first, and tests/serve.js serves it.
import { readdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';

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
