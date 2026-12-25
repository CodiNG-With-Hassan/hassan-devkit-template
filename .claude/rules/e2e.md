---
paths:
  - "apps/e2e/**"
  - "docs/testing/**"
---

<!-- The Playwright suite: its own stack, and how a test is written. Loads only when a matching file is touched. -->

## What a run does

`apps/e2e/playwright.config.ts` recreates the database `<DB_NAME>_e2e`, then starts the API and both
web apps on the checkout's dev ports + 10000. The web apps use their `e2e` configuration: the
production build, but with the relative `apiUrl`, so no test can reach a live API. A running dev
stack is neither used nor disturbed, except that outside the dev container its Postgres hosts the
database. A port that is already taken fails the run.

- One app: `pnpm e2e --project web-admin`. One test: `pnpm e2e -g SH-01`.
- A failed test leaves a screenshot and a trace in `apps/e2e/test-results/`.
- A new web app gets a `webServer` and a `projects` entry in the config, a port in
  `src/support/stack.ts`, and the `e2e` build and serve configurations in its `angular.json`.

## Writing a test

Copy `src/web-admin/shell.spec.ts` or `src/web-customer/shell.spec.ts`.

- Tests live in `src/<app>/<area>.spec.ts`. The title starts with the ID of the acceptance case it
  runs (`SH-01 …`), and the steps follow that case. API tests have no case and no ID.
- Find elements the way a user does: `getByRole`, `getByLabel`, `getByText`, with the English copy.
- Never write the project's name in a test: `project:rename` changes it in the app and not in the
  test. Take such text from the app's catalog, as `homeCopy` (`src/support/copy.ts`) does.
- Tests run in parallel against one database: each test creates the data it needs and never counts on
  another test's data or on an empty table.
- Wait with `await expect(…)`, never with a fixed delay.
