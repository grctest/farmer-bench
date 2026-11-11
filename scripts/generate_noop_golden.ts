/** Regenerates the golden no-operation run vectors for regression testing. */
import {
  createRun,
  endPhase,
  snapshot,
} from '../src/farmbench/engine/facade.ts';

const SEED = 'farmbench-noop-golden-v1';
const TICKS = 1_460;
const HASHES_PER_SHARD = 365;

const run = await createRun({ seed: SEED });
const hashes: string[] = [];
let current = run;
for (let index = 0; index < TICKS; index += 1) {
  current = endPhase(current);
  hashes.push(snapshot(current).stateHash);
}

const hashFiles: string[] = [];
for (let offset = 0; offset < hashes.length; offset += HASHES_PER_SHARD) {
  const chunkIndex = hashFiles.length + 1;
  const fileName = `noop-run-hashes-${String(chunkIndex).padStart(3, '0')}.json`;
  const chunk = hashes.slice(offset, offset + HASHES_PER_SHARD);
  const chunkPath = new URL(`../tests/golden/${fileName}`, import.meta.url);
  await Bun.write(chunkPath, `${JSON.stringify(chunk, null, 2)}\n`);
  hashFiles.push(fileName);
}

const golden = {
  schemaVersion: 2,
  seed: SEED,
  catalogHash: run.catalogHash,
  initialStateHash: snapshot(run).stateHash,
  finalClock: current.state.clock,
  hashFiles,
};

const path = new URL('../tests/golden/noop-run.json', import.meta.url);
await Bun.write(path, `${JSON.stringify(golden, null, 2)}\n`);
console.log(
  `Wrote ${hashes.length} hashes in ${hashFiles.length} shards to ${path.pathname}`,
);
