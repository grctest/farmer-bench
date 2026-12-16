import { readdirSync } from 'node:fs';
import { dirname, join, basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Resolve each prompt to its deep-analysis results folder under
 * `prompt_results/`.
 *
 * The results tree predates the prompt library's naming, so it does not mirror
 * it exactly: a category lives under its own root (see RESULTS_ROOTS), sub
 * folders are sometimes flattened, numeric prefixes are sometimes dropped and
 * the `-farmer` suffix comes and goes. Matching is therefore by token overlap
 * within the prompt's category and subcategory, never by a hardcoded table.
 */

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, '../..');

/** Category (first segment under gameplay_ux_prompts) to results root. */
export const RESULTS_ROOTS: Readonly<Record<string, string>> = {
  consequences: 'prompt_results/consequences',
  'plan-prompt': 'prompt_results/entity-readiness',
  'extra-prompts': 'prompt_results/agent-extra-readiness',
  testing_prompts: 'prompt_results/testing-readiness',
  'sales-prompts': 'prompt_results/agent-sales-readiness-v2',
  'environmental-prompts': 'prompt_results/agent-environmental-readiness-v2',
  'scenario-prompts': 'prompt_results/agent-readiness-v6',
};

const tokensOf = (text: string): Set<string> =>
  new Set(
    text
      .toLowerCase()
      .replace(/\.md$/, '')
      .split(/[-/]/)
      .filter((token) => token.length > 0 && token !== 'farmer'),
  );

/** Best of Jaccard and one-way containment of the folder name in the prompt. */
function overlap(want: ReadonlySet<string>, have: ReadonlySet<string>): number {
  let both = 0;
  for (const token of have) if (want.has(token)) both += 1;
  const jaccard = both / (want.size + have.size - both || 1);
  const containment = have.size === 0 ? 0 : both / have.size;
  return Math.max(jaccard, containment);
}

const directoryCache = new Map<string, readonly string[]>();

function resultDirs(root: string): readonly string[] {
  const cached = directoryCache.get(root);
  if (cached !== undefined) return cached;
  const found: string[] = [];
  const walk = (directory: string): void => {
    let hasMarkdown = false;
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (entry.name.endsWith('.md')) hasMarkdown = true;
    }
    if (hasMarkdown) found.push(directory);
  };
  walk(join(repoRoot, root));
  directoryCache.set(root, found);
  return found;
}

export interface ResultsMatch {
  /** Path relative to the repo root, e.g. `prompt_results/entity-readiness/animals/broiler`. */
  readonly directory: string;
  /** Overlap score in [0, 1]; below MATCH_THRESHOLD means no confident match. */
  readonly score: number;
}

const MATCH_THRESHOLD = 0.5;

/** Find the results folder for one prompt path under `gameplay_ux_prompts/`. */
export function resolveResultsDir(
  promptPath: string,
): ResultsMatch | undefined {
  const [category, ...rest] = promptPath.replace(/\.md$/, '').split('/');
  const slug = rest.pop() ?? '';
  const subcategory = rest.join('/');
  const root = category === undefined ? undefined : RESULTS_ROOTS[category];
  if (root === undefined) return undefined;
  const want = tokensOf(slug);
  let best: ResultsMatch | undefined;
  for (const directory of resultDirs(root)) {
    const relative = directory.slice(join(repoRoot, root).length + 1);
    const parent = dirname(relative);
    if (
      subcategory !== '' &&
      !(
        parent === subcategory ||
        parent.endsWith(`/${subcategory}`) ||
        subcategory.endsWith(parent)
      )
    ) {
      continue;
    }
    const score = overlap(want, tokensOf(basename(relative)));
    if (best === undefined || score > best.score) {
      best = {
        directory: `${root}/${relative}`,
        score,
      };
    }
  }
  return best !== undefined && best.score >= MATCH_THRESHOLD ? best : undefined;
}

/** The markdown documents inside a results folder, sorted. */
export function resultsDocs(directory: string): readonly string[] {
  return readdirSync(join(repoRoot, directory))
    .filter((name) => name.endsWith('.md'))
    .sort();
}
