/**
 * Structural check for the UX acceptance suite.
 *
 * The suite mirrors `gameplay_ux_prompts/` one-to-one, and each spec's test
 * titles are the prompt's own acceptance criteria copied verbatim. This script
 * proves the mirror is complete and consistent without launching a browser:
 *
 * - every prompt has exactly one spec at the same relative path, and no spec
 *   exists without a prompt;
 * - every spec loads its prompt with `loadPrompt(...)` and calls
 *   `sharedChecks()`;
 * - every acceptance criterion that the shared checks do not cover has at
 *   least one test whose title starts with the criterion;
 * - every test title belongs to a criterion, so nothing is renamed or invented;
 * - by default, no test may be a placeholder: `test.fixme` titles and test
 *   bodies without an `await`/`expect` are errors. Pass `--allow-placeholders`
 *   while a batch is still being upgraded.
 *
 * Pass category prefixes to check one part of the library while other parts
 * are still being written, or `--list <file>` for a file of prompt paths, one
 * per line:
 *
 *   bun run scripts/check-specs.ts plan-prompt/animals sales-prompts
 *   bun run scripts/check-specs.ts --list /tmp/opencode/chunk_00
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  isSharedCriterion,
  listPrompts,
  type GameplayPrompt,
} from '../support/prompts.ts';

const specsRoot = fileURLToPath(new URL('../specs', import.meta.url));
const args = process.argv.slice(2);
const allowPlaceholders = args.includes('--allow-placeholders');
const listIndex = args.indexOf('--list');
const listFile = listIndex === -1 ? undefined : args[listIndex + 1];
if (listIndex !== -1 && listFile === undefined) {
  console.error('--list needs a file of prompt paths, one per line.');
  process.exit(1);
}
const lines: readonly string[] =
  listFile === undefined
    ? []
    : readFileSync(listFile, 'utf8')
        .split(/\r\n|\r|\n/)
        .map((line) => line.trim().replace(/\.md$/, ''))
        .filter((line) => line.length > 0);
const prefixes =
  listIndex === -1
    ? args.filter((arg) => arg !== '--allow-placeholders')
    : args
        .filter(
          (arg) =>
            arg !== '--list' &&
            arg !== listFile &&
            arg !== '--allow-placeholders',
        )
        .concat(lines);
/** Filter on the path under the library, e.g. `plan-prompt/animals-01-layer-hen`. */
const selected = (relativePath: string): boolean =>
  prefixes.length === 0 ||
  prefixes.some(
    (prefix) =>
      relativePath === prefix || relativePath.startsWith(`${prefix}/`),
  );

function walkSpecs(directory: string, found: string[]): string[] {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) walkSpecs(path, found);
    else if (entry.name.endsWith('.e2e.ts')) found.push(path);
  }
  return found;
}

function specPathFor(prompt: GameplayPrompt): string {
  return join(specsRoot, prompt.category, `${prompt.slug}.e2e.ts`);
}

/** `test('title', ...)` and its `test.fixme` / `skip` / `fail` variants. */
const TEST =
  /test(?:\.(fixme|skip|fail))?\(\s*('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*")/g;

interface FoundTest {
  readonly kind: 'test' | 'fixme' | 'skip' | 'fail';
  readonly title: string;
  readonly body: string;
}

/** Unescape a TypeScript string literal captured by TEST. */
function unescape(literal: string): string {
  return literal.slice(1, -1).replace(/\\(.)/g, '$1');
}

/** Every declared test in a spec, with the source text of its body. */
function foundTests(text: string): FoundTest[] {
  const out: FoundTest[] = [];
  for (const match of text.matchAll(TEST)) {
    const start = (match.index ?? 0) + match[0].length;
    const end = text.indexOf('});', start);
    out.push({
      kind: (match[1] as FoundTest['kind'] | undefined) ?? 'test',
      title: unescape(match[2] ?? ''),
      body: text.slice(start, end === -1 ? text.length : end),
    });
  }
  return out;
}

const errors: string[] = [];
const prompts = listPrompts().filter((prompt) =>
  selected(`${prompt.category}/${prompt.slug}`),
);
const expected = new Set<string>();
let criteria = 0;
let shared = 0;

for (const prompt of prompts) {
  const path = specPathFor(prompt);
  expected.add(path);
  let text: string;
  try {
    text = readFileSync(path, 'utf8');
  } catch {
    errors.push(`missing spec: ${path}`);
    continue;
  }
  const load = `loadPrompt('${prompt.category}/${prompt.slug}.md')`;
  if (!text.includes(load)) errors.push(`${path}: missing ${load}`);
  if (!text.includes('sharedChecks()')) {
    errors.push(`${path}: missing sharedChecks()`);
  }
  const tests = foundTests(text);
  for (const criterion of prompt.acceptanceCriteria) {
    criteria += 1;
    if (isSharedCriterion(criterion)) {
      shared += 1;
      continue;
    }
    const matching = tests.filter((entry) =>
      entry.title.startsWith(criterion),
    );
    if (matching.length === 0) {
      errors.push(`${path}: missing test for criterion: ${criterion}`);
    }
    if (allowPlaceholders) continue;
    for (const entry of matching) {
      if (entry.kind === 'fixme') {
        errors.push(`${path}: placeholder test.fixme: ${entry.title}`);
      }
      if (!/\bawait\b|\bexpect\(/.test(entry.body)) {
        errors.push(`${path}: test body has no assertion: ${entry.title}`);
      }
    }
  }
  for (const entry of tests) {
    const known = prompt.acceptanceCriteria.some(
      (criterion) =>
        entry.title.startsWith(criterion) ||
        (isSharedCriterion(criterion) && entry.title === criterion),
    );
    if (!known) {
      errors.push(`${path}: test does not match a criterion: ${entry.title}`);
    }
  }
}

for (const path of walkSpecs(specsRoot, [])) {
  const relativePath = path.slice(specsRoot.length + 1).replace(/\.e2e\.ts$/, '');
  if (selected(relativePath) && !expected.has(path)) {
    errors.push(`spec without a prompt: ${path}`);
  }
}

if (errors.length > 0) {
  for (const error of errors) console.error(error);
  console.error(`\n${errors.length} problem(s).`);
  process.exit(1);
}
console.log(
  `ok: ${prompts.length} prompts, ${prompts.length} specs, ${criteria} criteria (${shared} covered by shared checks, ${criteria - shared} with their own tests).`,
);
