/** Probe 4: dirty-chunk detection, delta determinism and decode round-trip. */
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
import {
  computeDirtyChunks,
  decodeDelta,
  encodeDelta,
} from '../../../../../src/farmbench/engine/spatial/parallel/snapshot-delta.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const prev = new Float32Array(40);
const curr = new Float32Array(40);
for (let i = 0; i < 40; i += 1) {
  prev[i] = i * 0.5;
  curr[i] = i * 0.5;
}
curr[3] = 99; // chunk 0
curr[17] = -5; // chunk 2
curr[39] = 7.25; // chunk 4 (edge chunk, 5 cells)

const dirty = computeDirtyChunks(prev, curr, 8);
const dirtyUnorderedInput = computeDirtyChunks(curr, prev, 8);

let mismatchError: string | null = null;
try {
  computeDirtyChunks(prev, new Float32Array(39), 8);
} catch (error) {
  mismatchError = error instanceof Error ? error.message : String(error);
}

const deltaA = encodeDelta(curr, dirty, 8);
const deltaB = encodeDelta(curr, [...dirty].reverse(), 8);
const decoded = decodeDelta(prev, deltaA);
let decodedBitIdentical = decoded.length === curr.length;
for (let i = 0; i < decoded.length && decodedBitIdentical; i += 1) {
  if (Object.is(decoded[i], curr[i]) === false) decodedBitIdentical = false;
}

const rejects: Record<string, string> = {};
for (const [name, attempt] of Object.entries({
  unsortedChunkIds: () =>
    decodeDelta(prev, { ...deltaA, dirtyChunks: [...dirty].reverse() }),
  tamperedChecksumV2: () =>
    decodeDelta(prev, { ...deltaA, checksumV2: 'deadbeef' }),
  missingChecksumV2: () => {
    const { checksumV2: _drop, ...rest } = deltaA;
    return decodeDelta(prev, rest as typeof deltaA);
  },
  badPayloadLength: () =>
    decodeDelta(prev, { ...deltaA, payloadB64: 'AAAA' }),
})) {
  try {
    attempt();
    rejects[name] = 'NO THROW';
  } catch (error) {
    rejects[name] = error instanceof Error ? error.message : String(error);
  }
}

// Live 2-D grid-chunk delta from the dispatcher session (seed 1).
const catalog = await loadCatalogBundle();
const run = await createRun({ seed: '1' });
const session = createSession(run);
for (let i = 0; i < 2; i += 1) {
  const r = await invokeTool(session, 'end_phase', {});
  if (!r.ok) throw new Error(`end_phase failed: ${r.code}`);
}
const fieldId = session.run.state.fields[0]!.id;
const liveSnapshot = snapshotFieldGrid('1', fieldId, session.gridWorld);
const baseWorld = createGridWorld();
const baseEntry = restoreFieldGrid(liveSnapshot, '1', baseWorld);
const liveDelta = encodeFieldDelta('1', fieldId, 'moistureMm', session.gridWorld);
const decodedLayer = decodeFieldDelta(
  baseEntry.field.layers['moistureMm']!,
  baseEntry.field.grid,
  liveDelta,
);
const liveLayer = session.gridWorld.store.get(`1::${fieldId}`)!.field.layers['moistureMm']!;
let fieldDeltaMatches = decodedLayer.length === liveLayer.length;
for (let i = 0; i < decodedLayer.length && fieldDeltaMatches; i += 1) {
  if (Object.is(decodedLayer[i], liveLayer[i]) === false) fieldDeltaMatches = false;
}

console.log(
  JSON.stringify(
    {
      seed: '1',
      chunking: {
        chunkCells: 8,
        dirtyChunks: dirty,
        sortedAscending: dirty.every((chunk, index) => index === 0 || chunk > dirty[index - 1]!),
        complete: JSON.stringify(dirty) === JSON.stringify([0, 2, 4]),
        reverseDirection: dirtyUnorderedInput,
        lengthMismatchError: mismatchError,
      },
      delta: {
        kind: deltaA.kind,
        dirtyChunksSortedOnEncode: deltaA.dirtyChunks,
        payloadBytes: Buffer.from(deltaA.payloadB64, 'base64').length,
        checksum: deltaA.checksum,
        checksumV2: deltaA.checksumV2,
        deterministicForSameInput:
          canonicalStringify(deltaA) === canonicalStringify(deltaB),
        decodeBitIdentical: decodedBitIdentical,
        rejects,
      },
      liveFieldDelta: {
        kind: liveDelta.kind,
        layer: liveDelta.layer,
        gridChunks: liveDelta.gridChunks,
        totalChunks: session.gridWorld.store.get(`1::${fieldId}`)!.field.grid.chunks,
        chunkLensAligned: liveDelta.chunkLens.length === liveDelta.gridChunks.length,
        decodeMatchesLiveLayer: fieldDeltaMatches,
        layersEncodable: LAYER_NAMES.length,
      },
    },
    null,
    2,
  ),
);
