import { expect, test } from '@playwright/test';

test('SH-01 the start page opens with its shell and keeps the language and theme', async ({
  page,
}) => {
  await page.goto('/');
  const heading = page.getByRole('heading', { level: 1 });
  await expect(
    page.getByRole('link', { name: 'Go to the start page' }),
  ).toBeVisible();
  await expect(heading).toHaveText('Template admin');
  await expect(page.getByText('The staff app of the template.')).toBeVisible();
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
  await expect(heading).toHaveText('Template-beheer');
  await expect(
    page.getByText('De medewerkersapp van de template.'),
  ).toBeVisible();

  await page.getByRole('switch', { name: 'Donkere modus' }).click();
  await expect(body).not.toHaveCSS('background-color', lightBackground);

  await page.reload();
  await expect(heading).toHaveText('Template-beheer');
  await expect(
    page.getByRole('switch', { name: 'Donkere modus' }),
  ).toBeChecked();
  await expect(body).not.toHaveCSS('background-color', lightBackground);
});
