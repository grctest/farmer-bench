/**
 * Regenerate the spec files from the prompt library.
 *
 * The specs are a pure function of the prompts, so this script is the single
 * source of truth for their content: run it after the prompt library changes
 * and `check-specs.ts` after it to prove the mirror is complete.
 *
 * Existing specs are hand-maintained and never overwritten unless --force is
 * given, so an upgraded spec keeps its real checks when the library changes.
 *
 *   bun run scripts/generate-specs.ts                # every prompt
 *   bun run scripts/generate-specs.ts sales-prompts  # one category prefix
 *   bun run scripts/generate-specs.ts --write        # write missing files
 *   bun run scripts/generate-specs.ts --write --force  # rewrite everything
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  isSharedCriterion,
  listPrompts,
  type GameplayPrompt,
} from '../support/prompts.ts';
import { loadReport, verdictSummary } from '../support/reports.ts';

const specsRoot = fileURLToPath(new URL('../specs', import.meta.url));
const args = process.argv.slice(2);
const write = args.includes('--write');
const force = args.includes('--force');
const prefixes = args.filter((arg) => arg !== '--write' && arg !== '--force');

/** A TypeScript string literal for `text`, preferring single quotes. */
function literal(text: string): string {
  const quote = text.includes("'") && !text.includes('"') ? '"' : "'";
  const escaped = text
    .split('\\')
    .join('\\\\')
    .split(quote)
    .join(`\\${quote}`);
  return `${quote}${escaped}${quote}`;
}

/** Wrap words so each line of a JSDoc block fits in 80 columns. */
function docLines(text: string): string[] {
  const lines: string[] = [];
  let line = ' *';
  for (const word of text.split(/\s+/).filter((entry) => entry.length > 0)) {
    if (line.length + 1 + word.length > 79 && line.trim().length > 0) {
      lines.push(line);
      line = ' *';
    }
    line = `${line} ${word}`;
  }
  if (line.trim().length > 0) lines.push(line);
  return lines;
}

function supportImport(prompt: GameplayPrompt): string {
  const depth = prompt.category.split('/').length + 1;
  return `${'../'.repeat(depth)}support`;
}

export function renderSpec(prompt: GameplayPrompt): string {
  const support = supportImport(prompt);
  const report = loadReport(`${prompt.category}/${prompt.slug}.md`);
  const lines: string[] = [
    `import { sharedChecks, test } from '${support}/fixtures.ts';`,
    `import { loadPrompt } from '${support}/prompts.ts';`,
    '',
    '/**',
    ...docLines(`${prompt.title} - gameplay UX prompt`),
    ' *',
    ...docLines(
      prompt.guidedSurfaces.length === 0
        ? 'Where it appears (Guided Farm): the farm board, desks, dialogs and journal.'
        : `Where it appears (Guided Farm): ${prompt.guidedSurfaces}`,
    ),
    ' *',
    ...docLines(`Analysis (${report.verdictKind}): ${verdictSummary(report)}`),
    ' */',
    `const prompt = loadPrompt('${prompt.category}/${prompt.slug}.md');`,
    '',
    'test.describe(prompt.title, () => {',
    '  // The criteria almost every prompt repeats, written once.',
    '  sharedChecks();',
  ];
  const own = prompt.acceptanceCriteria.filter(
    (criterion) => !isSharedCriterion(criterion),
  );
  if (own.length > 0) {
    lines.push('', '  // Prompt-specific criteria, verbatim from the prompt.');
    for (const criterion of own) {
      lines.push(
        `  test.fixme(${literal(criterion)}, async () => { /* implement when the surface exists */ });`,
      );
    }
  }
  lines.push('});', '');
  return lines.join('\n');
}

let written = 0;
for (const prompt of listPrompts()) {
  const relative = `${prompt.category}/${prompt.slug}`;
  if (
    prefixes.length > 0 &&
    !prefixes.some(
      (prefix) =>
        relative === prefix || relative.startsWith(`${prefix}/`),
    )
  ) {
    continue;
  }
  const spec = renderSpec(prompt);
  if (!write) {
    console.log(`--- specs/${relative}.e2e.ts`);
    console.log(spec);
    continue;
  }
  const path = join(specsRoot, prompt.category, `${prompt.slug}.e2e.ts`);
  if (!force && existsSync(path)) continue;
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, spec);
  written += 1;
}
if (write) console.log(`wrote ${written} spec(s).`);
