/**
 * Fails when a module in a core layer has no consumer and is not marked as
 * intentionally dormant. Barrel-only imports (index/public-engine) and tests do
 * not count as consumers.
 *
 * Covers the implementation layers (engine, tools, runner, providers, season);
 * `catalog`, `cli`, `core` and `public` are data/entry-point layers whose files
 * are reached through barrels rather than direct consumers.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { basename, join, relative, resolve } from 'node:path';

const ROOT = resolve('src/farmbench');
const LAYERS = ['engine', 'tools', 'runner', 'providers', 'season'] as const;
const BARRELS = new Set([
  'src/farmbench/index.ts',
  'src/farmbench/public-engine.ts',
  'src/farmbench/engine/index.ts',
  'src/farmbench/tools/index.ts',
  'src/farmbench/runner/index.ts',
  'src/farmbench/providers/index.ts',
  'src/farmbench/season/index.ts',
]);

/** Modules known to be intentionally unwired, kept here until they are removed. */
const KNOWN_UNWIRED = new Set<string>([
  // Consumed only by unit tests; tests are intentionally not counted as callers.
  'runner/narrative.ts',
  'season/pilot.ts',
]);

/** Walk. */
function walk(dir: string): string[] {
  const entries = readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...walk(path));
    else if (entry.isFile() && entry.name.endsWith('.ts')) files.push(path);
  }
  return files;
}

const sourceFiles = [
  ...walk(ROOT).filter((file) => !BARRELS.has(relative(process.cwd(), file))),
  ...walk(resolve('scripts')),
];
const sources = sourceFiles.map((file) => ({
  file,
  text: readFileSync(file, 'utf8'),
}));

interface Orphan {
  readonly layer: string;
  readonly rel: string;
}

const orphans: Orphan[] = [];
let checkedFiles = 0;
for (const layer of LAYERS) {
  const layerDir = join(ROOT, layer);
  for (const file of walk(layerDir)) {
    checkedFiles += 1;
    const rel = relative(layerDir, file).replaceAll('\\', '/');
    if (rel.startsWith('state/') || rel.endsWith('/index.ts')) continue;
    const key = `${layer}/${rel}`;
    if (KNOWN_UNWIRED.has(key)) continue;
    const moduleName = basename(file, '.ts');
    const text = readFileSync(file, 'utf8');
    if (/@intentional-(dead|unwired)/.test(text)) continue;
    const importPattern = new RegExp(
      `(?:from\\s*|import\\s*\\()\\s*['"][^'"]*${moduleName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\.ts['"]`,
    );
    const consumed = sources.some(
      ({ file: sourceFile, text: source }) =>
        sourceFile !== file && importPattern.test(source),
    );
    if (!consumed) orphans.push({ layer, rel });
  }
}

if (orphans.length > 0) {
  console.error('Modules with no consumer:');
  for (const orphan of orphans)
    console.error(`  - ${orphan.layer}/${orphan.rel}`);
  console.error(
    'Wire them into a caller, delete them, or add @intentional-dead with a reason.',
  );
  process.exit(1);
}

console.log(`Orphan-module check passed (${checkedFiles} layer files).`);
