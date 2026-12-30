/**
 * Fixed-seed (seed=1) probe for the sharded-parity lens: reachability.
 *
 * 1. Default seed-1 run: does a tick emit a GRID_SHARD_PARITY notice?
 * 2. Opt-in `shardParityCheckEnabled` seed-1 run: does the opt-in tick emit the
 *    notice, and what metadata does it carry (bit vs checksum identity)?
 * 3. Public tool surface: is there any tool that varies worker count / shards?
 *
 * Run: bun prompt_results/agent-extra-readiness/spatial/06-sharded-parity-farmer/probes/probe-02-runner-reachability.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import {
  createRun,
  endPhase,
  stateHash,
} from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, availableTools } from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const catalog = await loadCatalogBundle();

function parityNotices(state: { readonly notices: readonly { readonly code: string }[] }) {
  return state.notices.filter((notice) => notice.code === 'GRID_SHARD_PARITY');
}

// 1. default run
const defaultRun = await createRun({ seed, catalog });
const defaultTick = endPhase(defaultRun);
console.log('== default seed-1 run (no flag) ==');
console.log(`notices=${defaultTick.state.notices.length}`);
console.log(`GRID_SHARD_PARITY notices=${parityNotices(defaultTick.state).length}`);
console.log(
  `stateHash=${stateHash(defaultTick.state)}`,
);

// 2. opt-in run
const parityRun = await createRun({
  seed,
  catalog,
  shardParityCheckEnabled: true,
});
const parityTick = endPhase(parityRun);
const notices = parityNotices(parityTick.state);
console.log('\n== opt-in shardParityCheckEnabled seed-1 run ==');
console.log(`GRID_SHARD_PARITY notices=${notices.length}`);
for (const notice of notices) {
  console.log(JSON.stringify(notice, null, 2));
}

// 3. public tool surface
const session = createSession(parityRun);
const tools = availableTools(session);
const workerish = tools.filter((name) => /worker|shard|parity|thread/i.test(name));
console.log('\n== public tool surface ==');
console.log(`tool count=${tools.length}`);
console.log(`worker/shard/parity/thread tools=${JSON.stringify(workerish)}`);
