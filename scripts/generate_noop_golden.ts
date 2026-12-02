/** Regenerates the sampled in-code no-operation golden canary. */
import {
  createRun,
  endPhase,
  snapshot,
} from '../src/farmbench/engine/facade.ts';

const SEED = 'farmbench-noop-golden-v1';
const TICKS = 24;

const run = await createRun({ seed: SEED });
const catalogHash = run.catalogHash;
const initialStateHash = snapshot(run).stateHash;
const canaryHashes: string[] = [];

let current = run;
for (let index = 0; index < TICKS; index += 1) {
  current = endPhase(current);
  canaryHashes.push(snapshot(current).stateHash);
}

const source = `export const NOOP_GOLDEN_SEED = '${SEED}';

export const NOOP_GOLDEN_CATALOG_HASH =
  '${catalogHash}';

export const NOOP_GOLDEN_INITIAL_STATE_HASH =
  '${initialStateHash}';

export const NOOP_GOLDEN_TICKS = ${String(TICKS)};

export const NOOP_GOLDEN_FINAL_CLOCK = {
  yearIndex: ${String(current.state.clock.yearIndex)},
  day: ${String(current.state.clock.day)},
  phase: '${current.state.clock.phase}',
  ticks: ${String(current.state.clock.ticks)},
} as const;

export const NOOP_GOLDEN_SAMPLE_TICKS: readonly number[] = [
${canaryHashes.map((_, index) => String(index)).join(', ')},
];

export const NOOP_GOLDEN_CANARY_HASHES: readonly string[] = [
${canaryHashes.map((hash) => `  '${hash}',`).join('\n')}
];
`;

const path = new URL('../tests/golden/canary-hashes.ts', import.meta.url);
await Bun.write(path, source);
console.log(`Wrote ${canaryHashes.length} canary hashes to ${path.pathname}`);
