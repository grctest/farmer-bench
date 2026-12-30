/** Probe 2: snapshotFieldGrid / restoreFieldGrid round-trip fidelity and tamper rejection. */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  createGridWorld,
  gridLiveChecksum,
  restoreFieldGrid,
  snapshotFieldGrid,
} from '../../../../../src/farmbench/engine/spatial/grid-tick.ts';
import { LAYER_NAMES } from '../../../../../src/farmbench/engine/spatial/layers.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();
const run = await createRun({ seed: '1' });
const session = createSession(run);
for (let i = 0; i < 3; i += 1) {
  const r = await invokeTool(session, 'end_phase', {});
  if (!r.ok) throw new Error(`end_phase failed: ${r.code}`);
}
const fieldId = session.run.state.fields[0]!.id;
const before = gridLiveChecksum(session.gridWorld);
const snap = snapshotFieldGrid('1', fieldId, session.gridWorld);
const freshWorld = createGridWorld();
const entry = restoreFieldGrid(snap, '1', freshWorld);
const after = gridLiveChecksum(freshWorld);

let layerMismatches = 0;
for (const layer of LAYER_NAMES) {
  const src = session.gridWorld.store.get(`1::${fieldId}`)?.field.layers[layer];
  const dst = entry.field.layers[layer];
  if (src === undefined || dst === undefined || src.length !== dst.length) {
    layerMismatches += 1;
    continue;
  }
  for (let i = 0; i < src.length; i += 1) {
    if (Object.is(src[i], dst[i]) === false) {
      layerMismatches += 1;
      break;
    }
  }
}

let tamperError: string | null = null;
try {
  restoreFieldGrid(
    { ...snap, checksumV2: 'deadbeef' } as typeof snap,
    '1',
    createGridWorld(),
  );
} catch (error) {
  tamperError = error instanceof Error ? error.message : String(error);
}

let droppedLayerError: string | null = null;
const noLayer = { ...snap, layers: { ...snap.layers } };
delete (noLayer.layers as Record<string, unknown>)['moistureMm'];
try {
  restoreFieldGrid(noLayer as typeof snap, '1', createGridWorld());
} catch (error) {
  droppedLayerError = error instanceof Error ? error.message : String(error);
}

let checksumTampError: string | null = null;
try {
  restoreFieldGrid(
    { ...snap, checksum: 'ffffffff', checksumV2: snap.checksumV2 } as typeof snap,
    '1',
    createGridWorld(),
  );
} catch (error) {
  checksumTampError = error instanceof Error ? error.message : String(error);
}

console.log(JSON.stringify({
  fieldId,
  cells: snap.layers['moistureMm']?.length,
  layerCount: LAYER_NAMES.length,
  checksum: snap.checksum,
  checksumV2: snap.checksumV2,
  beforeChecksum: before,
  afterChecksum: after,
  liveChecksumEqual: before === after,
  rasterLayersByteIdentical: layerMismatches === 0,
  mismatchedLayers: layerMismatches,
  tamperedChecksumV2Throws: tamperError,
  droppedLayerThrows: droppedLayerError,
  tamperedV1ChecksumThrows: checksumTampError,
}, null, 2));
