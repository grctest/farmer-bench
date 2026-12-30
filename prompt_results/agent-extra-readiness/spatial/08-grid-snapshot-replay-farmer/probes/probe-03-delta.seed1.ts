/** Probe 3: encodeFieldDelta determinism/ordering, clean-chunk skip and round-trip via decode. */
import { canonicalStringify } from '../../../../../src/farmbench/core/canonical.ts';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  createGridWorld,
  decodeFieldDelta,
  encodeFieldDelta,
  restoreFieldGrid,
  snapshotFieldGrid,
} from '../../../../../src/farmbench/engine/spatial/grid-tick.ts';
import { LAYER_NAMES } from '../../../../../src/farmbench/engine/spatial/layers.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();

async function runPhases(phases: number) {
  const run = await createRun({ seed: '1' });
  const session = createSession(run);
  for (let i = 0; i < phases; i += 1) {
    const r = await invokeTool(session, 'end_phase', {});
    if (!r.ok) throw new Error(`end_phase failed: ${r.code}`);
  }
  return session;
}

function compareDelta(a: unknown, b: unknown): boolean {
  return canonicalStringify(a) === canonicalStringify(b);
}

const first = await runPhases(1); // tick 1: dirty chunks present
const fieldId = first.run.state.fields[0]!.id;
const deltaA = encodeFieldDelta('1', fieldId, 'moistureMm', first.gridWorld);
const deltaB = encodeFieldDelta('1', fieldId, 'moistureMm', first.gridWorld);

const second = await runPhases(1);
const deltaReplay = encodeFieldDelta('1', fieldId, 'moistureMm', second.gridWorld);

const sorted = deltaA.gridChunks.every(
  (chunk, index) => index === 0 || chunk > deltaA.gridChunks[index - 1]!,
);

const snap = snapshotFieldGrid('1', fieldId, first.gridWorld);
const restored = restoreFieldGrid(snap, '1', createGridWorld());
const decoded = decodeFieldDelta(
  restored.field.layers['moistureMm']!,
  restored.field.grid,
  deltaA,
);
const liveLayer = first.gridWorld.store.get(`1::${fieldId}`)!.field.layers['moistureMm']!;
let decodedMatchesLive = decoded.length === liveLayer.length;
for (let i = 0; i < decoded.length && decodedMatchesLive; i += 1) {
  if (Object.is(decoded[i], liveLayer[i]) === false) decodedMatchesLive = false;
}

const totalChunks = first.gridWorld.store.get(`1::${fieldId}`)!.field.grid.chunks;

// After a full day (night close clears dirty bits), the delta is empty.
const night = await runPhases(3);
const nightDelta = encodeFieldDelta('1', fieldId, 'moistureMm', night.gridWorld);

const allLayers = LAYER_NAMES.map((layer) =>
  encodeFieldDelta('1', fieldId, layer, first.gridWorld),
);
const layerOrderSorted = allLayers.every((delta, i) =>
  i === 0 ? true : allLayers[i - 1]!.layer < delta.layer,
);

console.log(JSON.stringify({
  fieldId,
  tick1: {
    deltaKind: deltaA.kind,
    gridChunks: deltaA.gridChunks.length,
    totalChunks,
    dirtyChunkIdsSorted: sorted,
    deterministicWithinRun: compareDelta(deltaA, deltaB),
    deterministicAcrossReplay: compareDelta(deltaA, deltaReplay),
    decodeMatchesLive: decodedMatchesLive,
    layerDeltaCount: allLayers.length,
    layersSortedByName: layerOrderSorted,
    deltaChecksum: deltaA.delta.checksum,
  },
  nightClose: {
    tick: night.run.state.clock.ticks,
    gridChunks: nightDelta.gridChunks.length,
    chunkLensTotal: nightDelta.chunkLens.reduce((a, b) => a + b, 0),
  },
}, null, 2));
