# Stage 4 — Delta encoding

**Question:** drive `encodeFieldDelta`; are dirty chunks sorted and the payload deterministic
across replays? Is the field-level delta used by the persisted record, or only asserted in tests?

**Contract from docs.** `lat.md/spatial-internals.md#Delta encoding` (`:45-52`) says chunks are
sorted ascending, exact Float32 inequality flags a whole chunk, clean chunks are skipped, and
`grid-chunk-delta-v1` uses explicit `chunkLens` for short edge chunks. `lat.md/spatial-realism.md#Grid snapshots`
(`:45`) names both `encodeFieldDelta` and `encodeRecordFieldDelta` as producers of the wire format.

## What works (source-verified)

- `src/farmbench/engine/spatial/grid-tick.ts#encodeFieldDelta` (`:2112-2128`) builds a delta from
  the **live** entry: `grid: entry.field.grid`, `data: entry.field.layers[layer]`, and
  `gridChunks: entry.dirty.dirtyList()`. `DirtyChunks.dirtyList()` returns sorted chunk ids, and
  `encodeGridChunkDelta` (`:2085-2108`) preserves that order into `gridChunks`/`chunkLens`.
- `encodeChunkSlices` (`:2059-2082`) packs only the dirty chunks' cells into one Float32 vector and
  calls the shared `encodeDelta`; `chunkLens` is authoritative geometry. With no dirty chunks it
  emits an empty delta (`encodeDelta(packed, [], 1)`), so a clean layer carries no cells.
- `src/farmbench/engine/spatial/grid-tick.ts#decodeFieldDelta` (`:2163-2212`) enforces sorted, in-range
  chunk ids (`chunkId <= previousChunk` throws, `:2188-2195`), matching `chunkLens` to
  `chunkCellRange` (`:2197-2200`), and geometry agreement with the payload (`:2177-2179`), then
  overlays onto a copy of the base raster (`:2204-2210`). No timestamps or wall-clock input enter
  the record, so the payload is deterministic across replays.
- The persisted record does use a delta: `src/farmbench/persistence/grid-snapshots.ts#encodeAllLayerDeltas`
  (`:72-83`) sorts `Object.keys(record.layers)` and calls `encodeRecordFieldDelta` per layer, which
  rebuilds geometry and dirty bits from the full snapshot and produces the same sorted wire format
  (`grid-tick.ts#encodeRecordFieldDelta :2135-2160`).

## What is broken or missing for the agent

1. **`encodeFieldDelta` has no live caller in `src/`.** A source-wide search finds it only at its
   definition (`grid-tick.ts:2112`) and in tests
   (`tests/unit/engine/p1-spatial-realism.test.ts:220,227`,
   `tests/unit/engine/grid-tick-wiring.test.ts:438`, `tests/unit/engine/grid-audit-fixes.test.ts:604`).
   The persisted record uses the parallel helper `encodeRecordFieldDelta` instead. This is exactly
   the "published helper with no caller" defect the prompt flags: the docs' field-level delta
   encoder is dead in production. `decodeFieldDelta`, by contrast, is live (used by
   `restoreGridSnapshotsForReplay :246`).
2. **Redundant payload.** `persistGridSnapshots` stores `{ ...record, kind, deltas }`
   (`grid-snapshots.ts:52-55`). `record` already contains every full raster layer; `deltas` then
   encodes the dirty-chunk values of those *same* layers. On replay,
   `restoreGridSnapshotsForReplay` restores the full rasters (`:243`) and then overlays the deltas
   (`:245-252`) — i.e. it writes back identical bytes. `assertRestoredGridChecksum` (`:163-202`)
   confirms the overlay still equals `checksumV2`, so the deltas add no fidelity, only size.
   The doc's "base rasters retained only for clean chunks" (`grid-tick.ts#encodeRecordFieldDelta`
   comment `:2131-2133`) is not what the code stores.
3. **The agent cannot exercise the codec.** `get_grid_status` exposes dirty chunk ids and delta
   checksums but no encode/decode tool. Determinism is therefore a behind-the-scenes guarantee,
   not something the agent can verify for the persona's "deterministic across replays" check.
4. Runtime under `--seed 1` was **not re-probed** (operator constraint); determinism claims are
   derived from the codec's deterministic construction and committed test assertions.

## Fix

- Either call `encodeFieldDelta(seed, fieldId, layer, world)` from `snapshotSessionGrid` before
  `commitPhase` and pass those live deltas to `persistGridSnapshots` (removing
  `encodeRecordFieldDelta` from the hot path), or delete `encodeFieldDelta` from the public docs
  and source and name `encodeRecordFieldDelta` as the single encoder. Avoid two doc-named
  encoders with only one live.
- Persist **either** a compact base-plus-delta record (with an allocation descriptor so clean
  chunks need no base values) **or** the full rasters alone; do not store and replay both.
- Add a read-only tool that returns a field's delta record stats (`gridSnapshotDeltaStats`) so an
  agent can check sorted chunks/determinism without decoding rasters.

## Evidence

source-verified (call sites above); committed-artifact (tests that reference `encodeFieldDelta`,
read only); runtime-probed: none.
