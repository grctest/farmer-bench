/**
 * Print one parsed prompt. Useful while writing or reviewing a spec:
 *
 *   bun run parse-prompt.ts scenario-prompts/01-chicken-farmer.md
 */
import { loadPrompt } from '../support/prompts.ts';

const relativePath = process.argv[2];
if (relativePath === undefined) {
  console.error('usage: bun run parse-prompt.ts <path under gameplay_ux_prompts/>');
  process.exit(1);
}
const prompt = loadPrompt(relativePath);
console.log(`# ${prompt.title}`);
console.log(`source: ${prompt.sourcePath}`);
console.log(`fantasy: ${prompt.fantasy}\n`);
for (const criterion of prompt.acceptanceCriteria) console.log(`- ${criterion}`);
