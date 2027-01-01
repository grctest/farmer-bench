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
    let committed: {
      readonly schemaVersion?: unknown;
      readonly exports?: readonly unknown[];
      readonly fingerprint?: unknown;
    };
    try {
      committed = JSON.parse(existing) as typeof committed;
    } catch {
      process.stderr.write('  committed manifest is not valid JSON\n');
      process.exit(1);
    }
    const committedNames = Array.isArray(committed.exports)
      ? committed.exports.filter(
          (name): name is string => typeof name === 'string',
        )
      : [];
    const committedSet = new Set(committedNames);
    const generatedSet = new Set(generated.exports);
    const added = generated.exports.filter((name) => !committedSet.has(name));
    const removed = committedNames.filter((name) => !generatedSet.has(name));
    if (added.length > 0) {
      process.stderr.write(`  added exports: ${added.join(', ')}\n`);
    }
    if (removed.length > 0) {
      process.stderr.write(`  removed exports: ${removed.join(', ')}\n`);
    }
    if (
      added.length === 0 &&
      removed.length === 0 &&
      committedNames.length !== generated.exports.length
    ) {
      process.stderr.write('  committed exports contain duplicate names\n');
    }
    if (committed.schemaVersion !== generated.schemaVersion) {
      process.stderr.write(
        `  schemaVersion differs: ${String(committed.schemaVersion)} (committed) vs ${generated.schemaVersion} (generated)\n`,
      );
    }
    if (committed.fingerprint !== generated.fingerprint) {
      process.stderr.write(
        `  fingerprint differs: ${String(committed.fingerprint)} (committed) vs ${generated.fingerprint} (generated)\n`,
      );
    }
    if (
      added.length === 0 &&
      removed.length === 0 &&
      committed.fingerprint === generated.fingerprint &&
      committed.schemaVersion === generated.schemaVersion
    ) {
      process.stderr.write(
        '  export names match but serialization differs (run api:manifest)\n',
      );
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
