/**
 * Magic-number scan for engine system modules (X-02 hygiene instrument).
 *
 * Advisory only: always exits 0 so in-flight work in other chunks is never
 * blocked. Flags bare numeric literals outside const initializers, type
 * positions, imports, and case labels. Trivial values (0, 1, 2, 10, 100,
 * 1000) are excluded. Calibrated domain constants (conversion factors, clock
 * windows, catalog bands) dominate the counts; the report exists to spot
 * new unexplained literals during review, not to gate merges.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const ENGINE_ROOTS = [resolve(import.meta.dir, '../src/farmbench/engine')];

const TRIVIAL = new Set(['0', '1', '2', '10', '100', '1000']);

function stripNoise(text: string): string {
  return text
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|\s)\/\/.*$/gm, '$1')
    .replace(/'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`/g, '""');
}

function countMagicNumbers(path: string): number {
  const text = stripNoise(readFileSync(path, 'utf8'));
  let count = 0;
  for (const line of text.split('\n')) {
    const matches =
      line.match(
        /(?<![A-Za-z0-9_$.])(-?\d[\d_]*(?:\.\d+)?)(?![A-Za-z0-9_])/g,
      ) ?? [];
    for (const token of matches) {
      const value = token.replace(/_/g, '');
      if (TRIVIAL.has(value)) continue;
      if (/^\s*(?:export\s+)?const\s+[A-Z][A-Z0-9_]*\s*[:=]/.test(line)) {
        continue;
      }
      if (/^\s*import\b/.test(line)) continue;
      if (/case\s+-?\d/.test(line)) continue;
      count += 1;
    }
  }
  return count;
}

function collectFiles(root: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    const path = join(root, entry.name);
    if (entry.isDirectory()) files.push(...collectFiles(path));
    else if (entry.isFile() && entry.name.endsWith('.ts')) files.push(path);
  }
  return files;
}

const counts: { readonly path: string; readonly count: number }[] = [];
for (const root of ENGINE_ROOTS) {
  for (const path of collectFiles(root)) {
    const count = countMagicNumbers(path);
    if (count > 0) counts.push({ path, count });
  }
}
counts.sort((left, right) => right.count - left.count);
const total = counts.reduce((sum, entry) => sum + entry.count, 0);
console.log(
  `Magic-number scan (advisory): ${total} candidate literals across ${counts.length} engine files`,
);
for (const entry of counts.slice(0, 15)) {
  console.log(`  ${entry.count}\t${entry.path}`);
}
