import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Lat coverage gate: every core source file is anchored to the knowledge graph
 * and named from it.
 *
 * A source file must carry at least one `@lat` comment and appear as a
 * reference in `lat.md/`. The dashboard subprojects follow the same rule as
 * the benchmark; vendored UI primitives are the only exemption because they
 * hold no benchmark logic.
 */

const ROOTS = [
  'src/farmbench',
  'src/_elysia/app/src',
  'src/_astro/src',
] as const;

const SOURCE_EXTENSIONS = ['.ts', '.tsx', '.js', '.mjs'] as const;

/** Test tree roots: every test file must cite a spec section with an `@lat`. */
const TEST_ROOTS = [
  'tests',
  'src/_astro/tests',
  'src/_elysia/app/tests',
] as const;

/**
 * Vendored primitives and generated API types with no benchmark logic, exempt
 * from the anchor rule.
 */
const EXEMPT_PREFIXES = [
  'src/_astro/src/components/ui/',
  'src/_astro/src/api/generated/',
] as const;

/** Directories never scanned for sources or references. */
const SKIP_DIRECTORIES = new Set([
  'node_modules',
  'dist',
  '.astro',
  'test-results',
  'playwright-report',
  '.cache',
]);

function isTestFile(path: string): boolean {
  return /\.(test|spec)\.[cm]?[jt]sx?$/.test(path);
}

function isSourceFile(path: string): boolean {
  if (isTestFile(path)) return false;
  if (!SOURCE_EXTENSIONS.some((ext) => path.endsWith(ext))) return false;
  return !EXEMPT_PREFIXES.some((prefix) => path.startsWith(prefix));
}

function walk(dir: string, out: string[]): void {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (SKIP_DIRECTORIES.has(entry.name)) continue;
      walk(join(dir, entry.name), out);
    } else if (entry.isFile()) {
      out.push(join(dir, entry.name));
    }
  }
}

function sourceFiles(): string[] {
  const files: string[] = [];
  for (const root of ROOTS) {
    const found: string[] = [];
    walk(root, found);
    files.push(...found.filter(isSourceFile));
  }
  return files.sort();
}

function testFiles(): string[] {
  const files: string[] = [];
  for (const root of TEST_ROOTS) {
    const found: string[] = [];
    walk(root, found);
    files.push(...found.filter(isTestFile));
  }
  return files.sort();
}

function latMarkdownFiles(): string[] {
  const found: string[] = [];
  walk('lat.md', found);
  return found.filter((path) => path.endsWith('.md')).sort();
}

function latReferences(): Set<string> {
  const refs = new Set<string>();
  for (const path of latMarkdownFiles()) {
    const text = readFileSync(path, 'utf8');
    for (const match of text.matchAll(/\[\[(src\/[^#\]|]+)/g)) {
      refs.add(match[1] as string);
    }
    for (const match of text.matchAll(/`(src\/[^`]+)`/g)) {
      refs.add(match[1] as string);
    }
  }
  return refs;
}

function referenced(path: string, refs: ReadonlySet<string>): boolean {
  if (refs.has(path)) return true;
  const parent = path.slice(0, path.lastIndexOf('/'));
  return refs.has(parent) || refs.has(`${parent}/`);
}

/** Most files that may share one section before it stops identifying a module. */
const MAX_FILES_PER_TARGET = 8;

/** Sections exempt from the sharing cap because they index a whole layer. */
const SHARING_EXEMPT_TARGETS = new Set<string>();

const ANCHOR = /@lat:\s*\[\[([^\]]+)\]\]/;

const refs = latReferences();
const missingAnchor: string[] = [];
const missingReference: string[] = [];
const missingTestAnchor: string[] = [];
const duplicateAnchor: string[] = [];
const targetUsers = new Map<string, Set<string>>();
const files = sourceFiles();
for (const path of files) {
  const text = readFileSync(path, 'utf8');
  if (!text.includes('@lat:')) missingAnchor.push(path);
  if (!referenced(path, refs)) missingReference.push(path);
  const seen = new Set<string>();
  for (const line of text.split('\n')) {
    const match = ANCHOR.exec(line);
    if (match === null) continue;
    const target = match[1] as string;
    if (seen.has(target)) duplicateAnchor.push(`${path}: ${target}`);
    seen.add(target);
    const users = targetUsers.get(target) ?? new Set<string>();
    users.add(path);
    targetUsers.set(target, users);
  }
}
for (const path of testFiles()) {
  if (!readFileSync(path, 'utf8').includes('@lat:'))
    missingTestAnchor.push(path);
}
const oversharedTarget = [...targetUsers.entries()]
  .filter(
    ([target, users]) =>
      users.size > MAX_FILES_PER_TARGET && !SHARING_EXEMPT_TARGETS.has(target),
  )
  .map(([target, users]) => `${target} (${users.size} files)`);

for (const path of missingAnchor) {
  console.error(`${path}: no @lat anchor`);
}
for (const path of missingReference) {
  console.error(`${path}: not referenced from lat.md`);
}
for (const path of missingTestAnchor) {
  console.error(`${path}: test file has no @lat spec citation`);
}
for (const path of duplicateAnchor) {
  console.error(`${path}: duplicate @lat target`);
}
for (const target of oversharedTarget) {
  console.error(`over-shared lat.md section: ${target}`);
}
console.log(
  `lat coverage: ${files.length} source files, ${missingAnchor.length} unanchored, ${missingReference.length} unreferenced, ` +
    `${duplicateAnchor.length} duplicate, ${oversharedTarget.length} over-shared, ` +
    `${missingTestAnchor.length} tests unanchored`,
);
if (
  missingAnchor.length > 0 ||
  missingReference.length > 0 ||
  missingTestAnchor.length > 0 ||
  duplicateAnchor.length > 0 ||
  oversharedTarget.length > 0
) {
  process.exit(1);
}
