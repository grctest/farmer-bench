import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * One gameplay UX prompt as read from `gameplay_ux_prompts/<category>/<name>.md`.
 * The specs never re-type prompt prose: they import the parsed prompt by path.
 */
export interface GameplayPrompt {
  /** Path relative to the repo root, e.g. `gameplay_ux_prompts/scenario-prompts/01-chicken-farmer.md`. */
  readonly sourcePath: string;
  /** Category folder, e.g. `scenario-prompts` or `extra-prompts/information`. */
  readonly category: string;
  /** File name without `.md`, e.g. `01-chicken-farmer`. */
  readonly slug: string;
  /** First heading line without the ` - gameplay UX prompt` suffix. */
  readonly title: string;
  /** The `## Player fantasy` paragraph, joined to one line. */
  readonly fantasy: string;
  /** The Guided Farm bullet(s) of `## Where it appears`, joined to one line. */
  readonly guidedSurfaces: string;
  /** Every `- [ ] ...` line under `## Acceptance criteria`, in order. */
  readonly acceptanceCriteria: readonly string[];
}

const SUFFIX = ' - gameplay UX prompt';

/** Parse prompt markdown. Pure, so it is unit-tested against real prompt files. */
export function parseGameplayPrompt(
  markdown: string,
  sourcePath: string,
): GameplayPrompt {
  const lines = markdown.split(/\r\n|\r|\n/);
  const first = lines[0] ?? '';
  const title = first.startsWith('# ')
    ? first.slice(2).replace(new RegExp(`${SUFFIX}$`), '').trim()
    : sourcePath;
  const fantasy: string[] = [];
  const guided: string[] = [];
  const acceptanceCriteria: string[] = [];
  let section: 'none' | 'fantasy' | 'where' | 'criteria' = 'none';
  let bullet = '';
  const flush = (): void => {
    if (section === 'where' && bullet.startsWith('**Guided Farm:**')) {
      guided.push(bullet.replace('**Guided Farm:**', '').trim());
    }
    bullet = '';
  };
  for (const line of lines) {
    if (line.startsWith('## ')) {
      flush();
      if (line.startsWith('## Player fantasy')) section = 'fantasy';
      else if (line.startsWith('## Where it appears')) section = 'where';
      else if (line.startsWith('## Acceptance criteria')) section = 'criteria';
      else section = 'none';
      continue;
    }
    if (section === 'fantasy' && line.trim().length > 0) {
      fantasy.push(line.trim());
    }
    if (section === 'where') {
      if (line.startsWith('- ')) {
        flush();
        bullet = line.slice(2).trim();
      } else if (bullet.length > 0 && line.trim().length > 0) {
        bullet = `${bullet} ${line.trim()}`;
      }
    }
    if (section === 'criteria') {
      const match = line.match(/^- \[[ x]\] (.*)$/);
      if (match?.[1] !== undefined) acceptanceCriteria.push(match[1]);
    }
  }
  flush();
  const parts = sourcePath.replace(/^gameplay_ux_prompts\//, '').split('/');
  const fileName = parts.pop() ?? sourcePath;
  return {
    sourcePath,
    category: parts.join('/'),
    slug: fileName.replace(/\.md$/, ''),
    title,
    fantasy: fantasy.join(' '),
    guidedSurfaces: guided.join(' '),
    acceptanceCriteria,
  };
}

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, '../..');

/** Read and parse one prompt from the library by its path under `gameplay_ux_prompts/`. */
export function loadPrompt(relativePath: string): GameplayPrompt {
  const sourcePath = `gameplay_ux_prompts/${relativePath}`;
  const markdown = readFileSync(`${repoRoot}/${sourcePath}`, 'utf8');
  return parseGameplayPrompt(markdown, sourcePath);
}

const NOT_PROMPTS = new Set(['README.md', 'TEMPLATE.md', 'UX_LENS.md']);

function walkPrompts(directory: string, found: string[]): string[] {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) walkPrompts(path, found);
    else if (entry.name.endsWith('.md') && !NOT_PROMPTS.has(entry.name)) {
      found.push(path);
    }
  }
  return found;
}

/** Every prompt in the library, sorted by path, parsed from disk. */
export function listPrompts(): GameplayPrompt[] {
  const root = `${repoRoot}/gameplay_ux_prompts`;
  return walkPrompts(root, [])
    .map((path) => path.slice(root.length + 1))
    .sort()
    .map(loadPrompt);
}

/**
 * The shared sentences that the reusable checks in `fixtures.ts` cover
 * verbatim. Exact matches only: a prompt that phrases the idea differently
 * keeps its own stub, because its wording promises more than the shared check
 * proves (a specific flow, a specific ticket, a specific screen).
 */
const SHARED_CRITERIA: ReadonlySet<string> = new Set([
  'A student can complete the core task without reading JSON or a tool name.',
  'Every expensive or irreversible action has a preview and a confirmation.',
  'The result is visible in the journal/inbox and can be inspected.',
  'The result is visible in the journal/inbox and inspectable.',
  'Every irreversible or expensive action has a preview and a confirmation.',
  'Every irreversible action has a preview and a confirmation.',
]);

export function isSharedCriterion(criterion: string): boolean {
  return SHARED_CRITERIA.has(criterion);
}
