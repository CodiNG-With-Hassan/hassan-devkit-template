import { expect, test } from '@playwright/test';

test('SH-01 the start page arrives rendered and keeps the visitor’s choices', async ({
  page,
  request,
}) => {
  const introduction =
    'The customer site of the template, rendered on the server.';

  // What the server sends, before any script runs.
  const source = await (await request.get('/')).text();
  expect(source).toMatch(/<h1[^>]*>Template<\/h1>/);
  expect(source).toContain(introduction);

  await page.goto('/');
  await expect(
    page.getByRole('link', { name: 'Go to the start page' }),
  ).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Template');
  await expect(page.getByText(introduction)).toBeVisible();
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
  await expect(page.getByText('De klantensite van de template')).toBeVisible();

  await page.getByRole('switch', { name: 'Donkere modus' }).click();
  await expect(body).not.toHaveCSS('background-color', lightBackground);

  await page.reload();
  await expect(page.getByText('De klantensite van de template')).toBeVisible();
  await expect(
    page.getByRole('switch', { name: 'Donkere modus' }),
  ).toBeChecked();
  await expect(body).not.toHaveCSS('background-color', lightBackground);
});
