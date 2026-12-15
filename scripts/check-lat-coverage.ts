import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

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

/** Vendored primitives with no benchmark logic, exempt from the anchor rule. */
const EXEMPT_PREFIXES = ['src/_astro/src/components/ui/'] as const;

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

const refs = latReferences();
const missingAnchor: string[] = [];
const missingReference: string[] = [];
const files = sourceFiles();
for (const path of files) {
  const text = readFileSync(path, 'utf8');
  if (!text.includes('@lat:')) missingAnchor.push(path);
  if (!referenced(path, refs)) missingReference.push(path);
}

for (const path of missingAnchor) {
  console.error(`${path}: no @lat anchor`);
}
for (const path of missingReference) {
  console.error(`${path}: not referenced from lat.md`);
}
console.log(
  `lat coverage: ${files.length} source files, ${missingAnchor.length} unanchored, ${missingReference.length} unreferenced`,
);
if (missingAnchor.length > 0 || missingReference.length > 0) {
  process.exit(1);
}
