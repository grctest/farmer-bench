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
    try {
      const committed = JSON.parse(existing) as {
        readonly exports?: readonly unknown[];
      };
      if (Array.isArray(committed.exports)) {
        const committedNames = new Set(
          committed.exports.filter(
            (name): name is string => typeof name === 'string',
          ),
        );
        const generatedNames = new Set(generated.exports);
        const added = generated.exports.filter(
          (name) => !committedNames.has(name),
        );
        const removed = committed.exports.filter(
          (name): name is string =>
            typeof name === 'string' && !generatedNames.has(name),
        );
        if (added.length > 0) {
          process.stderr.write(`  added exports: ${added.join(', ')}\n`);
        }
        if (removed.length > 0) {
          process.stderr.write(`  removed exports: ${removed.join(', ')}\n`);
        }
      }
    } catch {
      process.stderr.write('  committed manifest is not valid JSON\n');
    }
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
