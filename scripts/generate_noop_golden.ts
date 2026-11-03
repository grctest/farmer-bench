import {
  createRun,
  endPhase,
  snapshot,
} from '../src/farmbench/engine/facade.ts';

const SEED = 'farmbench-noop-golden-v1';
const TICKS = 1_460;

const run = await createRun({ seed: SEED });
const hashes: string[] = [];
let current = run;
for (let index = 0; index < TICKS; index += 1) {
  current = endPhase(current);
  hashes.push(snapshot(current).stateHash);
}

const golden = {
  schemaVersion: 1,
  seed: SEED,
  catalogHash: run.catalogHash,
  initialStateHash: snapshot(run).stateHash,
  finalClock: current.state.clock,
  hashes,
};

const path = new URL('../tests/golden/noop-run.json', import.meta.url);
await Bun.write(path, `${JSON.stringify(golden, null, 2)}\n`);
console.log(`Wrote ${hashes.length} hashes to ${path.pathname}`);
