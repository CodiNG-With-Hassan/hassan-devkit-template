#!/usr/bin/env node

// Checks the Trellisly manifest (.trellisly.json) before it reaches the default branch, where an
// invalid one stops every runner:
//
//   1. it is valid by Trellisly's rules: the fields, their limits, and every pointer names a file
//      or a folder that git tracks here;
//   2. it has no field Trellisly does not read. Trellisly ignores such a field; here it is a typo
//      or a setting somebody believes is on;
//   3. .github/workflows/devcontainer.yml runs every command of the baseline inside the dev
//      container, so what a runner has to pass is what a pull request had to pass.
//
// A repository without the manifest does not use Trellisly and passes.

import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MANIFEST = '.trellisly.json';
const CI_WORKFLOW = '.github/workflows/devcontainer.yml';

const problems = [];
const isObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);

function finish() {
  for (const problem of problems) console.error(`  ❌ ${problem}`);
  if (problems.length > 0) process.exit(1);
  console.log(`  ✅ ${MANIFEST} is valid and CI runs its baseline`);
  process.exit(0);
}

function onlyFields(value, prefix, known) {
  for (const key of Object.keys(value)) {
    if (!known.includes(key)) problems.push(`\`${prefix}${key}\` is not a field Trellisly reads.`);
  }
}

/** The entries of a list field that are objects, each with its place in the file. */
function entries(value, field, min, max) {
  if (!Array.isArray(value) || value.length < min || value.length > max) {
    problems.push(`\`${field}\` must be a list of ${min} to ${max} entries.`);
    return [];
  }
  return value.flatMap((entry, index) => {
    const at = `${field}[${index}]`;
    if (isObject(entry)) return [{ entry, at }];
    problems.push(`\`${at}\` must be an object.`);
    return [];
  });
}

function isText(value, at, max) {
  const valid = typeof value === 'string' && value.trim() !== '' && value.trim().length <= max;
  if (!valid) problems.push(`\`${at}\` must be a text of 1 to ${max} characters.`);
  return valid;
}

if (!fs.existsSync(path.join(ROOT, MANIFEST))) {
  console.log(`  ✅ No ${MANIFEST}: this repository does not use Trellisly`);
  process.exit(0);
}

const bytes = fs.readFileSync(path.join(ROOT, MANIFEST));
if (bytes.length > 64 * 1024) problems.push(`${MANIFEST} is larger than 64 KiB.`);
let manifest;
try {
  // JSON.parse refuses the byte order mark that `ignoreBOM` keeps, as Trellisly does.
  manifest = JSON.parse(new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes));
} catch (error) {
  problems.push(`${MANIFEST} is not JSON in UTF-8: ${error.message}`);
  finish();
}
if (!isObject(manifest)) {
  problems.push(`${MANIFEST} must hold a JSON object.`);
  finish();
}
onlyFields(manifest, '', ['baseline', 'pointers']);

const ciCommands = fs
  .readFileSync(path.join(ROOT, CI_WORKFLOW), 'utf8')
  .split('\n')
  .filter((line) => !line.trim().startsWith('#') && line.includes('devcontainer exec '))
  .map((line) => line.trim());
for (const { entry, at } of entries(manifest.baseline, 'baseline', 1, 20)) {
  onlyFields(entry, `${at}.`, ['command', 'workingDirectory']);
  if (!isText(entry.command, `${at}.command`, 1000)) continue;
  const command = entry.command.trim();
  if ((entry.workingDirectory ?? '.') !== '.') {
    problems.push(`\`${at}.workingDirectory\`: ${CI_WORKFLOW} runs its commands in the root.`);
  }
  if (!ciCommands.some((line) => line.endsWith(` ${command}`))) {
    problems.push(`\`${at}.command\`: ${CI_WORKFLOW} does not run \`${command}\`.`);
  }
}

// What git tracks and not what is on the disk: an ignored file never reaches the default branch.
const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: ROOT, encoding: 'utf8' }).split(
  '\0',
);
for (const { entry, at } of entries(manifest.pointers ?? [], 'pointers', 0, 50)) {
  onlyFields(entry, `${at}.`, ['path', 'note']);
  if (entry.note !== undefined) isText(entry.note, `${at}.note`, 500);
  if (!isText(entry.path, `${at}.path`, 2048)) continue;
  const pointer = entry.path.trim();
  if (tracked.includes(pointer)) continue;
  if (pointer.endsWith('/') && tracked.some((file) => file.startsWith(pointer))) continue;
  problems.push(
    tracked.some((file) => file.startsWith(`${pointer}/`))
      ? `\`${at}.path\`: ${pointer} is a folder: end it with a slash.`
      : `\`${at}.path\`: git tracks no ${pointer} here.`,
  );
}

finish();
