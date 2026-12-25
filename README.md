# Template

The starting point of a new client web project: a NestJS API, an Angular staff app and a
server-rendered Angular customer site in one Nx pnpm-workspace monorepo, wired to
[`@coding-with-hassan/devkit`](https://github.com/CodiNG-With-Hassan/hassan-devkit). Click **Use
this template**, clone the new repository, and it runs:

```bash
pnpm install
pnpm docker:dev:up
```

Every name in it is a placeholder: the project name `template`, the ticket key `TPL`, the
`tpl-i18n` package, the host ports and the brand theme. Rename them for the real project before
the first feature.

## Repository Structure

```
template/
├── apps/
│   ├── api/                      # Backend  (NestJS 11, error-code contract)
│   ├── web-admin/                # Staff web app (Angular 22, PrimeNG, Tailwind)
│   ├── web-customer/             # Customer site (Angular 22, server-side rendered)
│   └── e2e/                      # End-to-end suite (Playwright) over the three apps
├── libs/                         # Shared libraries (workspace:* packages, consumed as source)
│   ├── api-types/                # Types generated from the API's OpenAPI spec
│   ├── api-client/               # Angular repositories generated from the same spec
│   ├── i18n/                     # Language list (en, nl) and the shared ERRORS catalog
│   ├── theme/                    # Brand tokens (PrimeNG preset, neutral placeholder)
│   ├── web-ui/                   # Shared Angular UI (logo, theme and language switches, field errors)
│   ├── shared-utils/             # Framework-agnostic helpers
│   └── assets/                   # Shared static assets
├── .devcontainer/                # Dev container: toolchain + Postgres, for work without a local setup
├── docker/                       # Docker Compose & dev Dockerfiles
├── docs/                         # ADRs, worktree guide, acceptance test cases
├── scripts/                      # Translation and manifest checks, pre-commit guards
├── .trellisly.json               # Trellisly manifest: what must pass, what an agent must read
├── nx.json                       # Nx task caching / affected config
├── pnpm-workspace.yaml           # Workspace packages + build allowlist
├── .env.dist                     # Environment template
└── package.json                  # Root scripts + the hassan-devkit config block
```

The way of working — worktrees, the pre-commit chain, CI, commit standards, the Claude Code
layer — comes from the devkit, configured in the `hassan-devkit` block of the root
`package.json`.

## Tech Stack

| Layer    | Technology                                             |
| -------- | ------------------------------------------------------ |
| Frontend | Angular 22 (SSR for the customer site), PrimeNG, Tailwind CSS, ngx-translate |
| Backend  | NestJS 11, TypeORM, Swagger, TypeScript                |
| Database | PostgreSQL 17                                          |
| Tooling  | pnpm workspace + Nx (task caching, affected)           |

## Prerequisites

- [Docker](https://docs.docker.com/get-docker/) and Docker Compose
- [Node.js](https://nodejs.org/) 26+
- [pnpm](https://pnpm.io/) 11

With Docker only, use the [dev container](#dev-container).

## Getting Started

From the monorepo root:

```bash
pnpm install            # one install at the repo root covers all apps
pnpm docker:dev:up      # Create .env from .env.dist, build (if needed) and start the enabled profiles
pnpm docker:dev:logs    # Follow logs
pnpm docker:dev:down    # Stop the stack
```

The stack starts with the `api` profile only (db, backend). Add a web dev server or pgAdmin when
you need them — `pnpm worktree:profiles add customer admin extras` — see
[docs/WORKTREES.md](docs/WORKTREES.md#profiles-what-runs-per-stack).

| Service      | Profile    | URL                       |
| ------------ | ---------- | ------------------------- |
| API          | `api`      | http://localhost:3000/api |
| Swagger      | `api`      | http://localhost:3000/api |
| Postgres     | `api`      | localhost:5432            |
| web-customer | `customer` | http://localhost:4200     |
| web-admin    | `admin`    | http://localhost:4201     |
| pgAdmin      | `extras`   | http://localhost:5050     |

pgAdmin default login: `admin@admin.com` / `postgres`

Dependency bumps need no extra step: `pnpm docker:dev:up` re-hashes the lockfile into the dev
image tag and mounts fresh `node_modules` volumes automatically.

Working on several tickets in parallel? Each one gets its own worktree and its own isolated dev
stack — see [docs/WORKTREES.md](docs/WORKTREES.md).

### Dev container

Two setups run the workspace, for two situations:

- **The dev stack** (`pnpm docker:dev:*`, above) is how a person runs the project on their own
  machine: Node and pnpm on the host, each app in its own container, one stack per worktree.
- **The dev container** (`.devcontainer/`) is a complete environment for a machine that has only
  Docker, or for a headless agent session: one container with git and the Node and pnpm versions
  the workspace declares, plus its own Postgres 17. The apps run as plain processes inside it.

Open the folder in an editor that supports dev containers, or use the
[CLI](https://github.com/devcontainers/cli). It needs Docker Compose 5.7 or later: with an older
one, a recent Buildx [stops the build](https://github.com/devcontainers/cli/issues/1320) with
"additional privileges requested".

```bash
devcontainer up --workspace-folder .
devcontainer exec --workspace-folder . pnpm verify                  # checks, lint, builds, e2e suite
devcontainer exec --workspace-folder . pnpm --filter api start:dev  # the API on port 3000
devcontainer exec --workspace-folder . pnpm api:types               # in a second terminal
```

There is no Docker inside the container, so `docker:dev:*`, `worktree:*` and `db:*` are for the
host only. Give the dev container a clone of its own: `node_modules` holds binaries for one
operating system, and a git worktree's `.git` points at a path the container cannot see. Two
clones whose folders have the same name would share one container; set a different
`COMPOSE_PROJECT_NAME` for each. On every pull request `.github/workflows/devcontainer.yml` builds
the dev container and, inside it, runs `pnpm verify` over every project, starts the API and
regenerates the API contract.

### Task running (Nx)

Root scripts fan out through Nx with caching:

```bash
pnpm build                 # nx run-many -t build (api + both web apps, production builds)
pnpm lint                  # nx run-many -t lint
pnpm format:check          # nx run-many -t format:check
pnpm affected              # lint + build only what changed vs main (hassan-devkit ci:affected)
pnpm ci:check              # what CI runs before lint+build: doctor, formatting, path-triggered checks
pnpm e2e                   # the Playwright suite (pnpm e2e --project web-admin for one app)
pnpm verify                # ci:check, affected and e2e: exit code 0 means the product works
pnpm api:types             # regenerate the OpenAPI spec, api-types and api-client from the running API
pnpm exec nx run api:lint  # single project target
```

The e2e suite starts its own copy of the API and both web apps (the checkout's dev ports + 10000)
against a database it drops and recreates on every run, `<DB_NAME>_e2e`. It uses the Postgres of the
dev container, or of the dev stack on your own machine: run `pnpm docker:dev:up` first.

> **Testing policy** — there is no unit-test gate: CI runs format, lint, production builds and the
> e2e suite. What the product should do is worded in the acceptance test cases in `docs/testing/`
> (English and Dutch, one file per frontend), which people review; the tests in `apps/e2e` check it
> by machine. Every change to user-facing behaviour ships with both; regenerate the
> workbooks with `pnpm test-cases:generate`. The `.xlsx` outputs are gitignored build artifacts —
> commit only the data files together with the feature.

## Starting a project from the template

1. **Use this template** on GitHub, then clone the new repository.
2. `pnpm install && pnpm docker:dev:up` — the stack must come up before anything is renamed.
3. Rename the placeholders: `pnpm exec hassan-devkit project:rename --name "Field Notes"` rewrites
   the project name, the ticket key, the `tpl-i18n` package and the host ports everywhere they
   occur (`--dry-run` shows what it would change), and `pnpm exec hassan-devkit project:check`
   exits 1 while one is left. Run `pnpm install` afterwards, and set the tracker in the
   `hassan-devkit` block (GitHub issues, a Jira project, or Trellisly).
4. Write the domain glossary (`CONTEXT.md`) and the project's first decisions (`docs/adr/`,
   continuing after the two house ADRs).
5. Replace the placeholder brand: the preset in `libs/theme`, the logo in `libs/web-ui`, the
   typeface in each app's `src/styles.css`.
6. Delete `packageRules` from `renovate.json` unless the project also wants devkit bumps merged
   unattended (see below), and enable Renovate on the repository.

## Maintaining the template

This repository is maintained like a project: its own CI (`.github/workflows/ci.yml`, scaffolded
by the devkit) runs the commit standard, format, lint and production builds on every pull
request, and a second workflow runs `pnpm verify` inside the [dev container](#dev-container).
Renovate (`renovate.json`) bumps `@coding-with-hassan/*` and merges the bump by itself when CI is
green. A devkit release that breaks the template therefore shows up as a red Renovate pull
request here. Tickets are this repository's GitHub issues, as `TPL-<n>`.

## Backend Conventions

- **Feature modules** live under `apps/api/src/<feature>/`; **entities** live in the top-level
  `apps/api/entities/` directory (created with the first entity), not inside feature modules.
- **TypeORM** runs with `synchronize: true` and no migration runner
  ([ADR 0001](docs/adr/0001-typeorm-synchronize-in-production.md)); the few steps synchronize
  cannot do are idempotent SQL in `apps/api/src/migrations/`, run from `main.ts`.
- **Errors** are codes, never text: throw `DomainException` with an `ErrorCode`; the frontends
  translate it ([ADR 0002](docs/adr/0002-error-codes-translated-by-the-frontends.md)).
- **Validation** is global (`AppValidationPipe`: `whitelist`, `forbidNonWhitelisted`,
  `transform`); DTOs use `class-validator` decorators.
- **Swagger** UI is at `/api`, the spec at `/api-json`; every route is served under the `/api`
  global prefix. Endpoints declare a response `type` so the generated client is typed.

## Languages

Both web apps ship in English and Dutch. See `.claude/rules/i18n.md` for how a language is added
and `libs/i18n/README.md` for how catalogs are shared and checked.

## With Trellisly

Two files let the runners of Trellisly work this repository's tickets. A project that does not use
Trellisly deletes both: nothing else needs them.

- **`.trellisly.json`**, the manifest, says what describes the code. `baseline` holds the commands
  that must pass on `main` before a runner takes a ticket: `pnpm verify`, in the
  [dev container](#dev-container), which has the dependencies installed by then. `pointers` holds
  the paths every agent reads first. Settings such as auto-merge are in Trellisly, never in this
  file. `scripts/check-trellisly-manifest.mjs`, part of `pnpm ci:check`, fails when the manifest is
  invalid or names a command that `.github/workflows/devcontainer.yml` does not run.
- **`.github/workflows/trellisly-runner.yml`** runs one ticket in this repository's GitHub Actions
  whenever Trellisly asks for it. Without Trellisly it never starts. Only runners in GitHub Actions
  need it, and they need three values under Settings → Secrets and variables → Actions, in the
  repository or its organization:

| Name                | Kind     | Value                                                                  |
| ------------------- | -------- | ---------------------------------------------------------------------- |
| `TRELLISLY_URL`     | Variable | The address of Trellisly, without `/api`                               |
| `TRELLISLY_TOKEN`   | Secret   | The access token Trellisly shows when the runner is registered         |
| `ANTHROPIC_API_KEY` | Secret   | The Anthropic API key the sessions run on                              |

## License

The template is [MIT](LICENSE) licensed. A repository made from it is its owner's to relicense:
replace `LICENSE` and the `license` fields in the root and `apps/api` `package.json` with the
project's own terms.
