import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseEnv } from 'node:util';

// Where the suite runs its own copy of the stack: next to the dev stack, never on top of it.
// Its ports are the checkout's dev ports + 10000 and its database is `<DB_NAME>_e2e`.

const repoRoot = join(import.meta.dirname, '../../../..');
const readEnv = (name: string) => {
  const file = join(repoRoot, name);
  return existsSync(file) ? parseEnv(readFileSync(file, 'utf8')) : {};
};
const checkout = { ...readEnv('.env.dist'), ...readEnv('.env') };

const e2ePort = (devPort: string | undefined) => Number(devPort) + 10_000;

export const ports = {
  api: e2ePort(checkout.DEVKIT_PORT_API),
  customer: e2ePort(checkout.DEVKIT_PORT_CUSTOMER),
  admin: e2ePort(checkout.DEVKIT_PORT_ADMIN),
};

// The dev container sets DB_* for its own Postgres. On a person's machine `.env` holds the names
// that resolve inside the dev stack, so from here its Postgres is the published host port.
const server = process.env.DB_HOST
  ? process.env
  : { ...checkout, DB_HOST: 'localhost', DB_PORT: checkout.DEVKIT_PORT_DB };

export const database = {
  DB_HOST: server.DB_HOST!,
  DB_PORT: server.DB_PORT!,
  DB_USERNAME: server.DB_USERNAME!,
  DB_PASSWORD: server.DB_PASSWORD!,
  DB_NAME: `${server.DB_NAME}_e2e`,
};
