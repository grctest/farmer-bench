/**
 * Fails when an engine module has no tick/tool consumer and is not marked as
 * intentionally dormant. Barrel-only imports (index/public-engine) and tests do
 * not count as consumers.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { basename, join, relative, resolve } from 'node:path';

const ROOT = resolve('src/farmbench');
const ENGINE = join(ROOT, 'engine');
const BARRELS = new Set([
  'src/farmbench/index.ts',
  'src/farmbench/public-engine.ts',
  'src/farmbench/engine/index.ts',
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

const engineFiles = walk(ENGINE);
const sourceFiles = [
  ...walk(ROOT).filter((file) => !BARRELS.has(relative(process.cwd(), file))),
  ...walk(resolve('scripts')),
];
const sources = sourceFiles.map((file) => ({
  file,
  text: readFileSync(file, 'utf8'),
}));

const orphans: string[] = [];
for (const file of engineFiles) {
  const rel = relative(ENGINE, file).replaceAll('\\', '/');
  if (rel.startsWith('state/') || rel.endsWith('/index.ts')) continue;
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
  if (!consumed) orphans.push(rel);
}

if (orphans.length > 0) {
  console.error('Engine modules with no tick/tool consumer:');
  for (const orphan of orphans) console.error(`  - engine/${orphan}`);
  console.error(
    'Wire them into a tick/tool, delete them, or add @intentional-dead with a reason.',
  );
  process.exit(1);
}

console.log(`Orphan-module check passed (${engineFiles.length} engine files).`);
