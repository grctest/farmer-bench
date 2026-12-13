# Findings and fixes (09 — LOD-delta farmer)

Severity counts: **2 high, 3 medium, 3 low**. Source-only audit; runtime not re-probed.

---

## HIGH-1 — LOD downgrade is unreachable in shipped runs

**Evidence.**
- `src/farmbench/engine/spatial/parallel/lod.ts#decideLOD` only steps the ladder when `estimateGridMB(cellsAt(input, cellM), layers) > maxGridMB` (`lod.ts:117`).
- `src/farmbench/engine/spatial/grid-tick.ts#ensureFieldGrid` passes one field's cells, 29 layers and `maxGridMB = input.maxGridMB ?? DEFAULT_MAX_GRID_MB` (256) (`grid-tick.ts:452-463`).
- Opening field `F-001` is 40 acres / 200×809 m (`src/farmbench/engine/scenario.ts:700-740`); the largest land parcel is 240 acres ≈ 971,246 m² → ≈107 MB < 256 MB.
- No run-config, CLI or tool exposes `maxGridMB` (grep over `src/farmbench/runner`, `cli`, `tools`), and `gridRef.cellM` defaults to 1 (`scenario.ts:511-520`).

**Impact.** The agent can never see a downgrade warning or a coarsened grid; the bounded-coarsening loop is dead code in practice. All LOD docs (`lat.md/spatial-internals.md#Level of detail`, `lat.md/spatial-realism.md#Grid truth`) describe behavior no shipped run reaches.

**Fix.**
- Add a run-config field (e.g. `spatial.maxGridMB`) resolved in `src/farmbench/engine/run-config.ts`, thread it through `applyGridTickToState` options into `ensureFieldGrid`, and expose it via a CLI flag.
- Or apply the cap farm-wide (sum of all field grids) inside `ensureFieldGrid`/a world-level guard, so a large multi-parcel farm can cross it.
- Add a fixed-seed scenario or test fixture with a field > ~571 acres (or a low cap) so the downgrade path is exercised end-to-end.

---

## HIGH-2 — `GRID_LOD_DOWNGRADE` is a droppable passive notice

**Evidence.**
- The notice is appended in `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState` (`grid-tick.ts:1174-1189`).
- `src/farmbench/engine/observe-views.ts` projects it with `noticeEnablingTool` (`observe-views.ts:4526-4545`); `GRID_LOD_DOWNGRADE` is absent from `NOTICE_TOOL_BY_CODE` (`src/farmbench/engine/observe-alerts.ts:3800-3912`), so it is passive.
- The 100-notice slice keeps actionable notices first and only the **latest** passive ones (`observe-views.ts:31`, `4562-4576`). With ≥100 actionable notices the LOD warning is dropped; only a `noticesDropped` count is disclosed.

**Impact.** The documented "never silent" guarantee fails exactly when the farm is busy and the warning matters most. The agent must call `get_grid_status` to recover it.

**Fix.**
- Register `GRID_LOD_DOWNGRADE: 'get_grid_status'` in `NOTICE_TOOL_BY_CODE` so it is actionable, and/or add it to the priority set in `observe-views.ts`.
- Alternatively surface LOD degradation as a dedicated observation field (e.g. `grid.lod`) rather than a notice.
- Emit it in the Morning phase only if the "Morning briefing" wording is intended (`grid-tick.ts:37-39`).

---

## MEDIUM-1 — `computeDirtyChunks` has no live caller

**Evidence.** `src/farmbench/engine/spatial/parallel/snapshot-delta.ts#computeDirtyChunks` is referenced only by `scripts/bench/parallel-bench.ts:198-203` and tests. Live dirty tracking uses `DirtyChunks` (`src/farmbench/engine/spatial/grid.ts:212-264`) and the persisted delta uses `entry.dirty.dirtyList()` / snapshot dirty bits (`grid-tick.ts:1600-1655`).

**Impact.** `lat.md/spatial-internals.md#Delta encoding` presents it as the change detector; a published, documented helper with no engine caller is exactly the advisory seam the prompt warns about.

**Fix.** Either delete/move it to the bench, or add a live consistency check (e.g. Night close asserts `computeDirtyChunks(prev, curr, chunkCells)` equals the bitset delta for one layer) so it earns its documentation.

---

## MEDIUM-2 — Persisted deltas are redundant over a full base snapshot

**Evidence.** `persistGridSnapshots` stores `{ ...record, kind: 'grid-chunk-delta-v1', deltas }` where `record.layers` is the full raster set (`src/farmbench/persistence/grid-snapshots.ts:57-70`); `restoreGridSnapshotsForReplay` restores the full base with `restoreFieldGrid` and then overlays deltas derived from the same record (`persistence/grid-snapshots.ts:243-252`).

**Impact.** Dirty-chunk deltas save no storage and the replay succeeds even if the delta were wrong; the "delayed replay" guarantee is not actually tested by production code. `GridDeltaSnapshotRecord`'s doc comment ("base rasters retained only for clean chunks") does not match what is persisted.

**Fix.** Decide the contract: either persist the base only for clean chunks and rely on deltas for dirty chunks (requires the base to be the previous committed snapshot), or drop the deltas and document them as observability metadata. Fix the comment either way.

---

## MEDIUM-3 — Delta header is unauthenticated and payload length unchecked

**Evidence.** `encodeDelta` checksums only payload bytes (`snapshot-delta.ts:89`, `127-134`); `decodeDelta` validates `cells` and the payload checksum but not `dirtyChunks` sortedness/uniqueness/range or that payload floats equal the sum of chunk spans (`snapshot-delta.ts:98-122`); `decodeFieldDelta` ignores `record.delta.dirtyChunks` (`grid-tick.ts:1664-1705`).

**Impact.** A corrupted header with an intact payload silently writes values into the wrong chunks or zero-fills a short payload. The outer snapshot checksumV2 catches this on the persisted path, but `decodeDelta`/`decodeFieldDelta` as published helpers do not.

**Fix.** Include header fields in the checksum (or checksum the canonical record), validate sorted/unique/in-range chunk ids on encode and decode, and assert decoded float count equals the expected span total.

---

## LOW-1 — `lodBriefingWarning` has no independent live caller

**Evidence.** `src/farmbench/engine/spatial/parallel/lod.ts#lodBriefingWarning` is called only by `enforceLOD` (`lod.ts:89`); the briefing path uses `decision.warning` directly (`grid-tick.ts:500`, `1187`).

**Fix.** Use `lodBriefingWarning(decision)` when projecting the notice, or remove the helper and its doc claim.

---

## LOW-2 — LOD notice is not restricted to the Morning briefing

**Evidence.** The notice is emitted on the first tick after allocation in whatever phase that is (`grid-tick.ts:1174-1189`), while `grid-tick.ts:37-39` and `lat.md/spatial-internals.md#Level of detail` say "Morning briefing".

**Fix.** Gate emission to `clock.phase === 'morning'`, or correct the documentation to "briefing/observation".

---

## LOW-3 — Delta bytes assume a little-endian host

**Evidence.** `encodeDelta` views a `Float32Array` buffer directly (`snapshot-delta.ts:69-73`) and `decodeDelta` views decoded bytes as `Float32Array` (`snapshot-delta.ts:111-115`); no byte-order check exists, while `lat.md/spatial-internals.md#Delta encoding` promises little-endian bytes.

**Fix.** Use `DataView` with explicit `littleEndian = true`, or assert `new Uint16Array(new Uint8Array([1,0]).buffer)[0] === 1` at module load.
