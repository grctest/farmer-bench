/** Probe 5: coarsened (5 m) grid snapshots replay bit-identically across a delayed delta. */
import { canonicalStringify } from '../../../../../src/farmbench/core/canonical.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { attachRealismZonesToField, buildOpeningStripZonesForField } from '../../../../../src/farmbench/engine/scenario.ts';
import {
  applyGridTickToState,
  createGridWorld,
  gridEntryFor,
  snapshotFieldGrid,
} from '../../../../../src/farmbench/engine/spatial/grid-tick.ts';
import {
  computeDirtyChunks,
  decodeDelta,
  encodeDelta,
} from '../../../../../src/farmbench/engine/spatial/parallel/snapshot-delta.ts';

const run = await createRun({ seed: '1' });
const baseField = run.state.fields[0]!;
const bigZones = buildOpeningStripZonesForField({
  fieldId: 'F-BIG',
  acres: 633,
  widthM: 1600,
});
const bigField = attachRealismZonesToField(
  { ...baseField, id: 'F-BIG', acres: 633, widthM: 1600, lengthM: 1600 },
  bigZones,
);
const world = createGridWorld();
const bigState = { ...run.state, fields: [bigField] };

const afterMorning = applyGridTickToState(bigState, '1', bigState.clock, { world });
const entry = gridEntryFor('1', 'F-BIG', world)!;
const baseSnap = snapshotFieldGrid('1', 'F-BIG', world);
const baseLayer = Float32Array.from(baseSnap.layers['moistureMm']!);
const baseBytes = canonicalStringify(baseSnap.layers['moistureMm']);

const afterAfternoon = applyGridTickToState(afterMorning, '1', afterMorning.clock, { world });
const nextSnap = snapshotFieldGrid('1', 'F-BIG', world);
const nextLayer = Float32Array.from(nextSnap.layers['moistureMm']!);

const dirtyChunks = computeDirtyChunks(baseLayer, nextLayer, 64 * 64);
const delta = encodeDelta(nextLayer, dirtyChunks, 64 * 64);
const replayed = decodeDelta(baseLayer, delta);
let bitIdentical = replayed.length === nextLayer.length;
for (let i = 0; i < replayed.length && bitIdentical; i += 1) {
  if (Object.is(replayed[i], nextLayer[i]) === false) bitIdentical = false;
}

let baseUnchanged = canonicalStringify(Array.from(baseLayer)) === baseBytes;
const higher = afterAfternoon.fields[0]!;
const entryAfter = gridEntryFor('1', 'F-BIG', world)!;
const liveMismatch = replayed.findIndex(
  (value, index) => Object.is(value, nextLayer[index]) === false,
);

console.log(
  JSON.stringify(
    {
      seed: '1',
      coarsening: {
        requestedCellM: bigField.gridRef!.cellM,
        actualCellM: entry.cellM,
        cells: entry.field.grid.cells,
        chunks: entry.field.grid.chunks,
        lodWarning: entry.lodWarning,
      },
      delayedReplay: {
        dirtyChunks: dirtyChunks.length,
        totalChunks: entry.field.grid.chunks,
        deltaKind: delta.kind,
        deltaChecksumV2: delta.checksumV2,
        payloadBytes: Buffer.from(delta.payloadB64, 'base64').length,
        replayBitIdentical: bitIdentical,
        firstMismatchIndex: liveMismatch,
        baseUnchanged: baseUnchanged,
        sameCellMAfterTick: entryAfter.cellM === entry.cellM,
        tickAdvanced: afterAfternoon.clock.ticks,
        gridQualityFields: Object.keys(afterAfternoon.gridQuality?.fields ?? {}),
      },
    },
    null,
    2,
  ),
);
