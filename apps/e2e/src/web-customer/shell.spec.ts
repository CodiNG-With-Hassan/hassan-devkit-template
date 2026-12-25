import { expect, test } from '@playwright/test';
import { homeCopy } from '../support/copy.ts';

const english = homeCopy('web-customer', 'en');
const dutch = homeCopy('web-customer', 'nl');
/** Text as the server writes it in HTML: the name of a project may hold an ampersand. */
const inHtml = (text: string) => text.replaceAll('&', '&amp;');

test('SH-01 the start page arrives rendered and keeps the visitor’s choices', async ({
  page,
  request,
}) => {
  // What the server sends, before any script runs.
  const source = await (await request.get('/')).text();
  expect(source).toContain(`>${inHtml(english.TITLE)}</h1>`);
  expect(source).toContain(inHtml(english.INTRO));

  await page.goto('/');
  await expect(
    page.getByRole('link', { name: 'Go to the start page' }),
  ).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    english.TITLE,
  );
  await expect(page.getByText(english.INTRO)).toBeVisible();
  await expect(
    page.getByRole('switch', { name: 'Dark mode' }),
  ).not.toBeChecked();
  const body = page.locator('body');
  const lightBackground = await body.evaluate(
    (element) => getComputedStyle(element).backgroundColor,
  );

  await page.getByRole('combobox').click();
  await page.getByRole('option', { name: 'Nederlands' }).click();
  await expect(
    page.getByRole('link', { name: 'Ga naar de startpagina' }),
  ).toBeVisible();
  await expect(page.getByText(dutch.INTRO)).toBeVisible();

  await page.getByRole('switch', { name: 'Donkere modus' }).click();
  await expect(body).not.toHaveCSS('background-color', lightBackground);

  await page.reload();
  await expect(page.getByText(dutch.INTRO)).toBeVisible();
  await expect(
    page.getByRole('switch', { name: 'Donkere modus' }),
  ).toBeChecked();
  await expect(body).not.toHaveCSS('background-color', lightBackground);
});
