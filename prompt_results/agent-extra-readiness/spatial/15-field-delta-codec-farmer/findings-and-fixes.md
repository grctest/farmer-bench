# Findings and fixes — field-delta-codec farmer

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher/CLI probe that produced the observed result. Probe outputs are summarized in [README.md](README.md). No source file was modified by this audit.

---

## F1 — Critical: `encodeFieldDelta` is broken at every default LOD and has zero live callers

**File/symbol:** `src/farmbench/engine/spatial/grid-tick.ts#encodeFieldDelta:1000-1035` (line 1024 `encodeDelta(packed, packedIds, cellsPerChunk)`) delegating to `src/farmbench/engine/spatial/parallel/snapshot-delta.ts#encodeDelta:48-91` (arithmetic at 56-60, copy loop at 63-68). It packs only dirty-chunk cells into a compact `packed` array (`grid-tick.ts:1014-1022`), then hands pseudo-ids `[0..n-1]` to a codec that reads `packed[chunkId * 4096 …]` as if ids were full-grid linear offsets.

**Live-caller chain:** none. Repo-wide grep finds `encodeFieldDelta` only at `grid-tick.ts:1000` (definition), `:984` (doc comment), and `tests/unit/engine/grid-tick-wiring.test.ts:45,430,751`. No `src/`, `scripts/`, CLI or tool caller. `lat.md/spatial-realism.md#Grid truth:17` nonetheless advertises it "encodes field-level chunk deltas for replay".

**`--seed 1` probe:** `p15-throw.ts` → `cellM 1` (52 chunks) `RangeError: length cannot be negative`; `cellM 10` (2 chunks) `RangeError: length cannot be negative`. `p15-codec2.ts` → `cellM 5` (3 chunks, lens `[2560,2560,1360]`) returns a record but the codec payload carries 4768 floats for a declared 6480 cells; `decodeFieldDelta` restores 4768 exact / **1712 wrong** cells (first wrong index 4768: expected `139.45`, got `0`). Two encodes are byte-identical (`checksum 335a74e6`), so the corruption is deterministic and silent, not a crash.

**Impact:** the documented replay codec cannot produce a correct `grid-chunk-delta-v1` record for any shipped grid resolution. At `cellM 5` it loses 26% of the raster without raising an error.

**Fix:** (1) add a compact-slice codec to `snapshot-delta.ts` — `encodePackedDelta(packed, ids, lens)` / `decodePackedDelta` — that serializes per-chunk lengths sequentially with no `id * chunkCells` offset assumption; keep linear `encodeDelta`/`decodeDelta` for the bench. (2) Replace the calls at `grid-tick.ts:1024` and `:1050`. (3) Add a `--seed 1` regression at `cellM 1/5/10` asserting multi-chunk round-trip equality and byte-identical re-encode.

---

## F2 — Critical: persistence writes full rasters, not the documented field delta; the bench codec is not the persistence path either

**File/symbol:** `src/farmbench/runner/session-commit.ts#snapshotSessionGrid:21-36` calls `src/farmbench/engine/spatial/grid-tick.ts#snapshotFieldGrid:914-927`, which calls `src/farmbench/engine/spatial/io.ts#snapshotGrid:41-76` (serializes all 18 layers). Records flow to `src/farmbench/persistence/snapshot-storage.ts:95-96` → `src/farmbench/persistence/grid-snapshots.ts#persistGridSnapshots:9-33`.

**Live-caller chain:** `commitSessionPhase` (`session-commit.ts:61,79`) → `snapshotSessionGrid` → `snapshotFieldGrid` → `writeSnapshotImpl` (`snapshot-storage.ts:68-96`) → `persistGridSnapshots`. No `encodeFieldDelta` and no `encodeDelta` appears in this chain. Caller matrix: `encodeDelta`/`decodeDelta`/`computeDirtyChunks` are called only by `scripts/bench/parallel-bench.ts:192-197`, `tests/unit/parallel-determinism.test.ts:91-95`, and the dead wrappers (F1).

**`--seed 1` probe:** `p15-persist.ts` → stored `grid_snapshot.record_json` keys `[cellM,checksum,cols,dirtyBits,fieldCapacityMm,fieldId,heightM,layers,qDay,rows,runningDayQ,thermalCount,thermalUnweighted,tickWeight,tickWeightThermal,version,widthM,wiltingPointMm]`; `hasKindGridChunkDeltaV1: false`, `hasFullLayers: true`, `layerCount: 18`, `checksum "8daecb75"`, `recordHashMatches: true`. `p15-codec.ts` → in-memory `snapshotFieldGrid` record likewise has no `kind`. `lat.md/persistence-formats.md#Grid snapshots:33-35` promises grid truth is persisted for replay, but the codec named in `lat.md/spatial-realism.md#Grid truth:17` is absent.

**Impact:** the lens premise ("GridChunkDelta replay codec is what persistence uses") is false. Replay cannot exercise the codec because the codec is never written; only full-raster snapshots exist on disk.

**Fix:** add a `codec_kind` column / record marker and have `snapshotSessionGrid` emit `encodeFieldDelta` records (after F1) for the audit's lens, retaining full rasters only as a bounded fallback; update `lat.md/persistence-formats.md#Grid snapshots` and `lat.md/spatial-internals.md#Delta encoding` to name the live record kind explicitly.

---

## F3 — High: `get_grid_status` exposes no snapshot id, layer, or dirty-chunk ids; a lost chunk is unobservable

**File/symbol:** `src/farmbench/tools/registry/observability.ts#liveGridSummary:412-448` and `#getGridStatus:450-538` (rows built at 481-524). It returns `fieldId`, `grid`, `liveGrid` (`cellM`, `checksum`, `moistureMm`, `zoneMoistureMm`), `activeOrders`, `dirtyZones`; `dirtyZones` comes from work-order zone progress (493-506), not `DirtyChunks.dirtyList()` (`grid.ts:240`). No tool in `src/farmbench/tools/registry/*.ts` exposes `snapshotId` or a replay path.

**Live-caller chain:** `observabilityToolEntries` (observability.ts) → `TOOL_REGISTRY` (`registry.ts`) → `availableToolsForState` / dispatcher; reachable by an agent in any phase (`phase: '*'`).

**`--seed 1` probe:** `p15-persist.ts` → `get_grid_status` `code "OK"`, `gridKeys [activeOrders,dirtyZones,fieldId,grid,liveGrid]`, `liveGridKeys [cellM,checksum,moistureMm,zoneMoistureMm]`, `hasSnapshotId: false`, `hasLayer: false`, `hasDirtyChunkIds: false`; `liveGrid.checksum "d83b6e63"` is present (the one working signal).

**Impact:** the prompt's explicit requirement — snapshot ids, layer, dirty-chunk ids and checksums so a codec mismatch or lost chunk is observable — is unmet on three of four fields. The F1 corruption at `cellM 5` would not change any visible tool output.

**Fix:** extend the `get_grid_status` row with `snapshotId`, `layers` (names + per-layer checksums), `dirtyChunks: entry.dirty.dirtyList()` and `replay: {recordKind, path}` (observability.ts:507-524); add a read-only `get_grid_snapshots` tool over the newest `grid_snapshot` row.

---

## F4 — High: replay never restores rasters and no production code reads persisted grid records

**File/symbol:** `src/farmbench/cli/commands/replay.ts:8,28` uses `src/farmbench/runner/replay-cursor.ts#openReplayCursor` (state frames only — no `gridSnapshot`/`restoreFieldGrid` reference). `src/farmbench/persistence/grid-snapshots.ts#readLatestGridSnapshots:36-73` is exposed on `RunStore` (`run-store.ts:172,569-571`) but has no production caller: its only invocation is `tests/unit/persistence/run-store.test.ts:440`, which manually passes records to `createSession`'s `gridSnapshots` option (`dispatcher.ts:235,383-385`).

**Live-caller chain that should exist but does not:** `farmbench replay <dir>` → `openReplayCursor` → `store.readLatestGridSnapshots(runId)` → `createSession(..., {gridSnapshots})` → `restoreFieldGrid` (`dispatcher.ts:384`). The middle two hops are absent in `src/`.

**`--seed 1` probe:** `bun run farmbench run --seed 1 --ruleset realism_v1 --cellM 5` → 1460 steps, `finalHash 07681afc…`; the data dir afterwards contained only the probe `.ts` files (no run archive), and `src/farmbench/cli/commands/run.ts` has no persistence call. `p15-persist.ts` proved the *test-only* path works (`restoredWorldSize 1`, `checksumsEqual true`), which is exactly the gap: it works only when a test wires it.

**Impact:** "stop and replay, compare rasters and final checksum" is impossible through the public surface. Replay compares state frames; grid rasters are neither restored nor bound into `finalHash`.

**Fix:** wire `readLatestGridSnapshots` into replay/resume, add `farmbench replay --grids <dir>` that prints and compares per-frame grid checksums, and bind grid checksums into the final verification evidence.

---

## F5 — High: `decodeFieldDelta` is unreachable in production and fed corrupt records

**File/symbol:** `src/farmbench/engine/spatial/grid-tick.ts#decodeFieldDelta:1038-1069`. Caller matrix: only `grid-tick.ts:984` (doc), `:1038` (definition), and `tests/unit/engine/grid-tick-wiring.test.ts:44,434,750`. The live restore path uses `restoreFieldGrid:937-976` → `io.ts#restoreGrid:79-130` (full raster), not the delta decoder.

**`--seed 1` probe:** `p15-codec2.ts` (`tamper`) confirms its guards work — `RangeError: delta cells mismatch`, `RangeError: delta checksum mismatch`, `RangeError: delta base length mismatch` — but its round-trip on a real multi-chunk record yields `wrong: 1712`. So the guard logic is sound; the path is dead and the input is broken (F1).

**Impact:** even after F1 is fixed, replay would still use full rasters unless F4 is fixed; the documented delta decoder remains advisory.

**Fix:** route `createSession` restore through `decodeFieldDelta` when a record's `kind === 'grid-chunk-delta-v1'` (stage 4 fix), and add the integration test from F1/F4.

---

## F6 — Medium: the mandated unit test gives false confidence (single-chunk blind spot)

**File/symbol:** `tests/unit/engine/grid-tick-wiring.test.ts:416-446` clears all dirty bits and marks only chunk 0 on a 128×64 grid before calling `encodeFieldDelta`/`decodeFieldDelta`. `tests/unit/persistence/run-store.test.ts:413-449` tests full-raster persistence, not the field delta. `tests/unit/parallel-determinism.test.ts:91-95` and `scripts/bench/parallel-bench.ts:192-197` test the bench codec on synthetic arrays.

**Live-caller chain:** test harness only; `bun test tests/unit/engine/grid-tick-wiring.test.ts` → 17 pass / 0 fail — yet probes on the same live source show all default LODs broken.

**Impact:** the green suite is the reason a broken replay codec can ship unnoticed; it is the "only the other codec tested" failure mode from section 3 stage 8.

**Fix:** replace the single-chunk case with a multi-chunk `--seed 1` case at `cellM 1/5/10`, and add a persistence→replay integration test (F4) that fails on the current code.

---

## F7 — Medium: the dirty set is field-wide, so the `layer` parameter over-encodes

**File/symbol:** `src/farmbench/engine/spatial/grid.ts#DirtyChunks:194-249` is one bitset per field; `src/farmbench/engine/spatial/grid-tick.ts#encodeFieldDelta:1000-1035` reads `entry.dirty.dirtyList()` at line 1008 regardless of its `layer` argument. `GridFieldEntry` (`grid-tick.ts:125-144`) has no per-layer dirty state.

**`--seed 1` probe:** `p15-codec.ts` → `dirty [0,1,2]` for the whole field after one tick; no per-layer breakdown exists to compare against.

**Impact:** a per-layer `grid-chunk-delta-v1` cannot express "only this layer changed"; clean layers are re-encoded, inflating payloads and masking which physical process dirtied a chunk.

**Fix:** add per-layer dirty bitsets (or drop the `layer` parameter and document a single default layer); expose `dirtyList()` in `get_grid_status` (F3).

---

## F8 — Low: documented helper `encodeFieldDelta` has no public-surface export

**File/symbol:** `src/farmbench/engine/spatial/grid-tick.ts#encodeFieldDelta:1000`, `#decodeFieldDelta:1038`, `src/farmbench/persistence/grid-snapshots.ts#persistGridSnapshots:9`, `#readLatestGridSnapshots:36` appear in none of `src/farmbench/index.ts`, `ops-surface.ts`, or `public/*`.

**Live-caller chain:** an agent can only reach these through a source-reading caller or the test harness; no tool or CLI command exposes them.

**Impact:** even a correctly wired codec could not be invoked or inspected via the tool surface the persona is required to use.

**Fix:** export the record types and codec helpers on `src/farmbench/public/*` and surface one read-only grid-delta tool (F3 fix), then regenerate `api-manifest.json`.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | `encodeFieldDelta` throws at `cellM 1/10` and silently loses 1712/6480 cells at `cellM 5`; zero live callers |
| F2 | Critical | Persistence writes full-raster `GridTickSnapshot` records, not `grid-chunk-delta-v1`; bench codec not on persistence path |
| F3 | High | `get_grid_status` exposes no snapshot id, layer, or dirty-chunk ids — lost chunks undetectable |
| F4 | High | Replay never restores rasters; `readLatestGridSnapshots` has no production caller; CLI run persists nothing |
| F5 | High | `decodeFieldDelta` unreachable from any session; live restore uses full rasters |
| F6 | Medium | Mandated unit test marks one chunk and passes while all default LODs are broken |
| F7 | Medium | Field-wide dirty bitset makes the `layer` parameter over-encode |
| F8 | Low | Codec helpers absent from the public API/tool surface |
