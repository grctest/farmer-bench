/**
 * Short two-session grid isolation probe over the public dispatcher path.
 *
 * Opens two sessions on the same seed, interleaves phases, mutates one
 * session's raster, and prints both worlds' checksums, cache scopes and
 * full rollup cache stats. Complements `realism/bench/bench.json` (which
 * records only the single-session year).
 *
 * Usage: bun scripts/bench/grid-isolation-probe.ts [--seed 1] [--phases 4]
 */
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { gridLiveChecksum } from '../../src/farmbench/engine/spatial/grid-tick.ts';
import { rollupCacheStats } from '../../src/farmbench/engine/spatial/parallel/rollup-cache.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';

function parseArg(name: string, fallback: string): string {
  const index = process.argv.indexOf(name);
  if (index === -1) return fallback;
  const value = process.argv[index + 1];
  if (value === undefined || value.startsWith('--')) {
    throw new Error(`${name} requires a value`);
  }
  return value;
}

const seed = parseArg('--seed', '1');
const phases = Math.max(1, Number(parseArg('--phases', '4')));

const first = createSession(
  await createRun({
    seed,
    spatial: { zonesEnabled: true, gridEnabled: true },
  }),
);
const second = createSession(
  await createRun({
    seed,
    spatial: { zonesEnabled: true, gridEnabled: true },
  }),
);

const opening = {
  worldScopeA: first.gridWorld.rollupCache.scope,
  worldScopeB: second.gridWorld.rollupCache.scope,
  openingLiveGridA:
    (
      (await invokeTool(first, 'get_grid_status')).data as Record<
        string,
        unknown
      >
    )?.grids ?? null,
};

for (let phaseIndex = 0; phaseIndex < phases; phaseIndex += 1) {
  await invokeTool(first, 'end_phase');
  await invokeTool(second, 'end_phase');
}

const beforeA = gridLiveChecksum(first.gridWorld);
const beforeB = gridLiveChecksum(second.gridWorld);
const entry = [...first.gridWorld.store.values()][0];
if (entry !== undefined) {
  entry.field.layers.moistureMm[0] =
    (entry.field.layers.moistureMm[0] ?? 0) + 10;
}
const afterA = gridLiveChecksum(first.gridWorld);
const afterB = gridLiveChecksum(second.gridWorld);

const statusA = await invokeTool(first, 'get_grid_status');
const statusB = await invokeTool(second, 'get_grid_status');

console.log(
  JSON.stringify(
    {
      kind: 'grid-isolation-probe',
      seed,
      phases,
      worldScopeA: first.gridWorld.rollupCache.scope,
      worldScopeB: second.gridWorld.rollupCache.scope,
      distinctWorlds: first.gridWorld !== second.gridWorld,
      distinctCaches:
        first.gridWorld.rollupCache !== second.gridWorld.rollupCache,
      checksumA: beforeA,
      checksumB: beforeB,
      checksumAAfterMutation: afterA,
      checksumBAfterAOnlyMutation: afterB,
      aChanged: beforeA !== afterA,
      bUnchanged: beforeB === afterB,
      cacheA: rollupCacheStats(first.gridWorld.rollupCache),
      cacheB: rollupCacheStats(second.gridWorld.rollupCache),
      statusACode: statusA.code,
      statusBCode: statusB.code,
      openingLiveGridA: opening.openingLiveGridA,
    },
    null,
    2,
  ),
);
