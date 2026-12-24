// Drops and recreates the suite's own database, so every run starts from the schema the entities
// define. Runs before the API starts, with the same DB_* variables (playwright.config.ts).
import { Client } from 'pg';

const { DB_HOST, DB_PORT, DB_USERNAME, DB_PASSWORD, DB_NAME } = process.env;
if (!DB_NAME?.endsWith('_e2e')) {
  throw new Error(`Refusing to drop "${DB_NAME}": not an e2e database.`);
}

const client = new Client({
  host: DB_HOST,
  port: Number(DB_PORT),
  user: DB_USERNAME,
  password: DB_PASSWORD,
  database: 'postgres',
});

try {
  await client.connect();
} catch (error) {
  console.error(
    `No Postgres at ${DB_HOST}:${DB_PORT}. Outside the dev container the suite uses the dev stack's: run \`pnpm docker:dev:up\` first.`,
  );
  throw error;
}
const name = client.escapeIdentifier(DB_NAME);
await client.query(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`);
await client.query(`CREATE DATABASE ${name}`);
await client.end();
