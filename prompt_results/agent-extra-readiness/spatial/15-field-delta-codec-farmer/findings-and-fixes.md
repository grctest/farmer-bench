# Findings and fixes — field-delta-codec farmer

Severity ordered. Probes were executed with Node 26 native TS loading (`/tmp/opencode/fb-probe-spatial.mjs`); an in-memory `node:sqlite` DB with a `finalize()` shim exercised the real persistence helpers. `bun` is absent — see blocker.

## F-15-01 (HIGH) — replay decodes deltas onto a zero base and zeroes clean chunks

**Source-verified chain.** `persistGridSnapshots` (`src/farmbench/persistence/grid-snapshots.ts:35-64`) writes, for each of 18 layers, a `grid-chunk-delta-v1` record produced by `encodeRecordFieldDelta` (`src/farmbench/engine/spatial/grid-tick.ts:1217-1245`) over the bitset restored from `record.dirtyBits` (`:1227-1229`). `readLatestGridSnapshots` (`:81-109`) verifies the SHA-256 of the canonical record. `restoreGridSnapshotsForReplay` (`:163-187`) restores the *full* raster via `restoreFieldGrid` (`:174`), then for every delta calls `decodeFieldDelta(new Float32Array(entry.field.grid.cells), entry.field.grid, delta)` (`:177-180`) — a zero base — and writes the result over the whole restored layer with `.set(data)` (`:182`). `decodeFieldDelta` (`:1248-1279`) copies the base and overlays only the dirty chunks, so all clean cells become 0. The intended contract is explicit at `grid-tick.ts:1214-1215`: "base rasters retained only for clean chunks".

**Runtime-probed.** 1000×1000 m / 10 m grid (4 chunks), all `phosphorusKgHa = 77`, only chunk 0 dirty. `decodeFieldDelta` with zero base → cell 64 = **0**; with full raster base → 77. A real `persistGridSnapshots` → `readLatestGridSnapshots` → `restoreGridSnapshotsForReplay` cycle produced `gridEntryFor(...).field.layers.phosphorusKgHa[64] === 0`. All 18 deltas were present and the record hash verified, so storage is sound and replay is the corrupting step.

**Agent impact.** A stop/replay mid-season silently changes field truth; `gridLiveChecksum` of the replayed world will not equal the uninterrupted run, and no checksum error is raised. Any decision based on N/P/K, pH or moisture after replay is wrong in clean chunks.

**Fix.** Change `:177-180` to `decodeFieldDelta(entry.field.layers[delta.layer], entry.field.grid, delta)` (the function already promises base immutability via `new Float32Array(base)` at `:1261`); skip the overlay when `delta.gridChunks.length === 0`. Add a regression test with ≥2 chunks where only one is dirty and assert cell-for-cell equality with the committed snapshot.

## F-15-02 (HIGH) — `encodeFieldDelta` has no live caller; persistence uses a sibling

**Source-verified chain.** `encodeFieldDelta` (`grid-tick.ts:1186-1210`) is exported and documented as the phase-snapshot encoder, but repo-wide grep finds it only in `tests/unit/engine/grid-tick-wiring.test.ts:430` and `tests/unit/engine/p1-spatial-realism.test.ts:220`. The live persistence caller (`grid-snapshots.ts:73`) calls `encodeRecordFieldDelta` instead. The two functions produce the same `grid-chunk-delta-v1` shape (compare `:1200-1209` and `:1235-1244`) but take different inputs (live world vs persisted record).

**Runtime-probed.** `encodeFieldDelta('probe-seed','F-DELTA','phosphorusKgHa', world)` → `{ kind:'grid-chunk-delta-v1', dirty:[0], chunkLens:[1024], deltaKind:'grid-delta-v1' }`; `decodeFieldDelta` round-tripped it byte-identically. So the helper works in isolation — it is merely unwired.

**Agent impact.** A published "live codec" that replay/persistence never invokes is misleading: a fix made only to `encodeFieldDelta` would not change persisted data.

**Fix.** Make persistence call a single public encoder (e.g. have `encodeFieldDelta` accept a `GridSnapshot` via a shared internal `encodeChunkSlices`, or export one canonical function and make the other a thin alias). Add a caller assertion to `check-unused-exports` for the codec family.

## F-15-03 (MEDIUM) — `computeDirtyChunks` is bench-only, not the snapshot path

`parallel/snapshot-delta.ts:21-45` is named in `lat.md/spatial-internals.md#Delta encoding` as the helper that "finds changes". Live `src/` callers: none. Only `scripts/bench/parallel-bench.ts:198-201` and `tests/unit/parallel-determinism.test.ts:91`. The field delta instead uses the 2-D `DirtyChunks` bitset (`grid.ts:211`) maintained by coverage rasterization and grid-tick. Fix: document the split (linear bench codec vs grid bitset) in the doc, or reuse `computeDirtyChunks` in `encodeChunkSlices` if semantics allow.

## F-15-04 (MEDIUM) — codec mismatch/lost chunk is not observable through `get_grid_status`

`get_grid_status` (`src/farmbench/tools/registry/grid.ts:78-184`, registered at `tools/registry.ts:43,126`) exposes `snapshotId` and, per field/layer, `dirtyChunkIds` (`:160-167`). It does **not** expose a checksum or the delta payload. `gridLiveChecksum` is computed in `sessionSpatialTelemetry` (`runner/session-commit.ts:45-58`) but that value goes to operator telemetry/`season/attempt.ts:646`, not to the agent's `get_observation` (dispatcher only adds round counts via `withObservationRounds`, `tools/tool-codes.ts:114-128`). The prompt cites `tools/registry/observability.ts` for this tool; that file has no `get_grid_status`. Fix: add `checksum` and `deltaChecksum` to the tool's `snapshotLayers` rows and correct the citation.

## F-15-05 (LOW) — shared codec is correctly reused; geometry checks hold

Contrary to the "bench-only codec" suspicion, `encodeChunkSlices` (`grid-tick.ts:1160-1183`) calls `encodeDelta` (`parallel/snapshot-delta.ts:48-91`) at `:1181`, and `decodeFieldDelta` calls `decodeDelta` (`:94-124`) at `:1260`. **Runtime-probed:** `encodeDelta([1,2,3,4],[0],4)` → `kind:'grid-delta-v1'`, base64 payload `AACAPwAAAEAAAEBAAACAQA==`, and `decodeDelta` restored `[1,2,3,4]`; `decodeFieldDelta` rejected a tampered `chunkLens` (`"delta cells mismatch"`) and left the base unchanged on a successful decode. No fix needed to the codec itself.

## Blocker / non-findings

`bun` is not installed (`bun: command not found`). `bun run farmbench smoke --seed 1`, `bun test tests/unit/engine/grid-tick-wiring.test.ts`, and a bun-based `persistGridSnapshots`/`readLatestGridSnapshots` harness were **not** run. Importing runner modules under Node fails with `ERR_UNSUPPORTED_ESM_URL_SCHEME` on `bun:` specifiers, so no stop/replay 365-day season is claimed. All replay results above are from the in-memory `node:sqlite` probe, which used a `statement.finalize = () => {}` shim because Node's `StatementSync` lacks bun's `finalize` API.
