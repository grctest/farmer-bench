import {
  computeDirtyChunks,
  encodeDelta,
  decodeDelta,
} from '/workspace/farmer-bench/src/farmbench/engine/spatial/parallel/snapshot-delta.ts';
import { createRun } from '/workspace/farmer-bench/src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '/workspace/farmer-bench/src/farmbench/runner/dispatcher.ts';
import { encodeFieldDelta, decodeFieldDelta } from '/workspace/farmer-bench/src/farmbench/engine/spatial/grid-tick.ts';

const out: Record<string, unknown> = {};

const n = 100, chunk = 10;
const prev = new Float32Array(n);
const curr = new Float32Array(n);
for (let i = 0; i < n; i++) prev[i] = i;
for (let i = 0; i < n; i++) curr[i] = i;
// change cells in chunks 1, 5, 9 (out of order on purpose)
for (const i of [15, 55, 95]) curr[i] = 999;
const dirty = computeDirtyChunks(prev, curr, chunk);
out.computeDirtyChunks = {
  dirty,
  sorted: JSON.stringify(dirty) === JSON.stringify([...dirty].sort((a, b) => a - b)),
  complete: dirty.length === 3 && dirty.every((c) => curr.some((v, i) => Math.floor(i / chunk) === c && v !== prev[i])),
};

const d1 = encodeDelta(curr, dirty, chunk);
const d2 = encodeDelta(curr, dirty, chunk);
out.encodeDelta = {
  dirtyChunksSorted: JSON.stringify(d1.dirtyChunks) === JSON.stringify([...d1.dirtyChunks].sort((a, b) => a - b)),
  checksum: d1.checksum,
  checksumFormat8Hex: /^[0-9a-f]{8}$/.test(d1.checksum),
  payloadB64Length: d1.payloadB64.length,
  deterministicAcrossCalls: d1.payloadB64 === d2.payloadB64 && d1.checksum === d2.checksum,
  unsortedInputStillSorted: JSON.stringify(encodeDelta(curr, [9, 1, 5], chunk).dirtyChunks) === JSON.stringify([1, 5, 9]),
};
const restored = decodeDelta(prev, d1);
out.roundTrip = {
  bitIdentical: restored.every((v, i) => v === curr[i]),
  cleanChunksUntouched: restored.every((v, i) => !dirty.includes(Math.floor(i / chunk)) ? v === prev[i] : true),
  tamperRejected: (() => { try { decodeDelta(prev, { ...d1, checksum: 'deadbeef' }); return false; } catch (e) { return String(e); } })(),
};

// Live field-level delta wrapper on a freshly allocated grid (mirrors audit 08)
const run: any = await createRun({ seed: '1', rulesetId: 'realism_v1', spatial: { cellM: 10 } });
const s: any = createSession(run);
await invokeTool(s, 'end_phase', {});
out.encodeFieldDelta = (() => {
  try {
    const rec = encodeFieldDelta('1', 'F-001', 'moistureMm', s.gridWorld);
    const base = new Float32Array(rec.cells);
    const decoded = decodeFieldDelta(base, (run.state.fields[0] as any).gridRef, rec);
    return { ok: true, gridChunks: rec.gridChunks.length, deltaChecksum: rec.delta.checksum, roundTripLen: decoded.length };
  } catch (e) {
    return { ok: false, error: String(e) };
  }
})();
console.log(JSON.stringify(out, null, 2));
