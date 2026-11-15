/** Generates or checks the public API manifest (CS-05/BP-05). */
import { readFileSync, writeFileSync } from 'node:fs';
import { canonicalHash } from '../src/farmbench/core/canonical.ts';

const MANIFEST_PATH = 'src/farmbench/api-manifest.json';
const CHECK = process.argv.includes('--check');

/** Sorted runtime export names from the public entry point. */
async function manifest(): Promise<{
  readonly schemaVersion: 1;
  readonly exports: readonly string[];
  readonly fingerprint: string;
}> {
  const api = (await import('../src/farmbench/index.ts')) as Record<
    string,
    unknown
  >;
  const exports = Object.keys(api).sort();
  return {
    schemaVersion: 1,
    exports,
    fingerprint: canonicalHash(exports),
  };
}

const generated = await manifest();
const text = `${JSON.stringify(generated, null, 2)}\n`;
if (CHECK) {
  let existing = '';
  try {
    existing = readFileSync(MANIFEST_PATH, 'utf8');
  } catch {
    process.stderr.write(`missing ${MANIFEST_PATH}; run api:manifest\n`);
    process.exit(1);
  }
  if (existing !== text) {
    process.stderr.write('public API manifest is out of date\n');
    process.exit(1);
  }
  process.stdout.write(
    `public API manifest matches ${generated.exports.length} exports\n`,
  );
} else {
  writeFileSync(MANIFEST_PATH, text);
  process.stdout.write(
    `wrote ${MANIFEST_PATH} with ${generated.exports.length} exports\n`,
  );
}
