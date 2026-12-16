/**
 * Print the prompt -> prompt_results mapping, one line per prompt:
 *
 *   bun run scripts/results-index.ts            # every prompt
 *   bun run scripts/results-index.ts --missing  # only unmatched prompts
 *
 * The mapping is resolved by token overlap (see support/results.ts) because
 * the results tree predates the prompt library's naming.
 */
import { resolveResultsDir } from '../support/results.ts';
import { listPrompts } from '../support/prompts.ts';

const missingOnly = process.argv.includes('--missing');
let missing = 0;
for (const prompt of listPrompts()) {
  const relative = `${prompt.category}/${prompt.slug}.md`;
  const match = resolveResultsDir(relative);
  if (match === undefined) {
    missing += 1;
    console.log(`${relative} -> MISSING`);
  } else if (!missingOnly) {
    console.log(`${relative} -> ${match.directory} (${match.score.toFixed(2)})`);
  }
}
console.error(
  `${missing} prompt(s) without a confident results folder.`,
);
