import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// The start pages carry the name of the project, which `project:rename` changes in the catalogs.
// So a test takes that text from the catalog the app ships, and never repeats the name itself.

const repoRoot = join(import.meta.dirname, '../../../..');

interface HomeCopy {
  TITLE: string;
  INTRO: string;
}

/** The text of an app's start page in one language. */
export function homeCopy(
  app: 'web-admin' | 'web-customer',
  language: 'en' | 'nl',
): HomeCopy {
  const file = `apps/${app}/public/assets/i18n/home/${language}.json`;
  const catalog = JSON.parse(readFileSync(join(repoRoot, file), 'utf8')) as {
    HOME: HomeCopy;
  };
  return catalog.HOME;
}
