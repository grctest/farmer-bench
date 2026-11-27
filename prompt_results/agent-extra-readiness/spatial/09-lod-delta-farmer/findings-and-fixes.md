# Findings and fixes — LOD coarsening and dirty-chunk deltas

Severity order: Medium → Low (no Critical/High: the core mechanics are live, bounded, and runtime-verified). Every finding cites a file/symbol pair with its live-caller chain or a `--seed 1` probe actually executed today (see [README.md](README.md)). `[SOURCE]` = direct read; `[PROBE]` = executed.

---

## F1 — Medium: `lodBriefingWarning`/`enforceLOD` are dead; the notice bypasses them

**File/symbol:** `src/farmbench/engine/spatial/parallel/lod.ts#lodBriefingWarning:57-59` is called only by `#enforceLOD:75`; `enforceLOD` has no caller in `src/`, `scripts/`, `tests/`. The live path is `src/farmbench/engine/spatial/grid-tick.ts#ensureFieldGrid:392-397` calling `decideLOD`, storing `lodWarning: decision.warning` at `:428`, then `applyGridTickToState:836-848` pushing `GRID_LOD_DOWNGRADE` with `message: entry.lodWarning`. `restoreFieldGrid:1119-1121` reuses `lodWarned`.

**`--seed 1` probe:** `enforceLOD` on a degraded decision returns a non-null `briefingWarning` identical to `decision.warning` and `mustWarn:true` — so it works, but nobody calls it. The seeded realism field stayed at 1 m / ≈16.7 MB, so no live notice was observed (source-verified path only).

**Impact:** `lat.md/spatial-internals.md#Level of detail:35-37` names `lodBriefingWarning` as the surfacing helper; an auditor trusting that would count a warning a live run never emits through that helper. The agent-visible outcome still holds via `state.notices`.

**Fix:** call `enforceLOD` at `ensureFieldGrid:392` and use `{briefingWarning, mustWarn}` to build the notice; or delete both helpers and correct the doc. Add an end-to-end test forcing a downgrade and asserting a `GRID_LOD_DOWNGRADE` notice in `buildObservation`.

---

## F2 — Medium: `computeDirtyChunks` is bench-only, not the live dirty detector

**File/symbol:** `src/farmbench/engine/spatial/parallel/snapshot-delta.ts#computeDirtyChunks:21-45` callers: `scripts/bench/parallel-bench.ts:198,201` only. Live dirtiness uses `src/farmbench/engine/spatial/grid.ts#DirtyChunks` (marked at `grid-tick.ts:915-919`, read via `dirtyList()` at `:542,748,1194`, snapshotted at `:1075`). `encodeChunkSlices:1160-1183` needs `chunkLens` for short 2-D edge chunks, which the fixed-slice `computeDirtyChunks` cannot supply.

**`--seed 1` probe:** `computeDirtyChunks(prev,curr,64)` → `[0,6]`; the persisted 18-layer commit reported dirty chunk ids from persisted `gridChunks`, not from this helper.

**Impact:** `lat.md/spatial-internals.md#Delta encoding:41-45` names `computeDirtyChunks` as the detector feeding the replay codec; on the live path that is false.

**Fix:** relabel it as a bench codec helper in the doc, or route it into `encodeChunkSlices` with explicit per-chunk lengths. Do not replace `DirtyChunks.dirtyList()` with fixed-size slices — 5/10 m edge chunks would break.

---

## F3 — Medium: no structured LOD/dirty/delta telemetry in agent observation

**File/symbol:** `src/farmbench/tools/registry/grid.ts#liveGridSummary:39-75` returns `{cellM, checksum, moistureMm, zoneMoistureMm}` only when a live world context exists; `get_grid_status` payload (`:143-180`) has no `lodDegraded`, `ladder`, `dirtyCount`, `estMB`, or delta checksums. `src/farmbench/engine/observe.ts#buildObservation` has no LOD section, only generic notices (`:2449-2451`).

**Impact:** the persona cannot verify "bounded, warned, replayable coarsening" from its briefing; `cellM:5` and a degraded warning are indistinguishable without reading raw notice text.

**Fix:** extend `GridFieldStats` output in `lastGridTickStats()` (`grid-tick.ts:149-162` already has `lodDegraded`, `dirtyBefore`, `dirtyClosed`, `cells`, `checksum`) into `buildObservation` and `get_grid_status`, and include per-layer delta checksums from `getGridStatus` (`persistence/grid-snapshots.ts:127-153`).

---

## F4 — Low: `GRID_ESTIMATE_LAYERS` is 27, not the 12 used in older bench estimates

**File/symbol:** `src/farmbench/engine/spatial/grid-tick.ts#GRID_ESTIMATE_LAYERS:120-121` = `LAYER_NAMES.length (18) + QUALITY_CHANNELS.length (6) + 3 = 27`; `estimateGridMB` is called with this at `:394`. `scripts/bench/parallel-bench.ts:363` still prints `estimateGridMB(CELLS_PER_FIELD*FIELDS, 12)`. `[PROBE]` 1e6 cells → 102.997 MB at 27 layers vs 37.25 MB at 12.

**Impact:** bench memory projections understate the live guard's estimate by >2.7×; the LOD decision at the 256 MB cap differs for large fields.

**Fix:** make the bench import `GRID_ESTIMATE_LAYERS` from `grid-tick.ts` (or a shared constant) instead of hard-coding 12; update `lat.md/spatial-internals.md#Level of detail:37` to state 27 explicit layers.

---

## F5 — Low: the warned, coarsened persisted replay was not runtime-probed end-to-end

**File/symbol:** source path exists (`ensureFieldGrid:392-415` → `snapshotFieldGrid:1068-1081` → `encodeRecordFieldDelta:1217-1245` → `restoreGridSnapshotsForReplay:163-187` → `decodeFieldDelta:1248-1279`), and codec/restore were probed, but no forced 5 m/10 m persisted replay was executed in this audit.

**Impact:** "coarsened deltas cannot drift between runs" is supported by codec determinism and by source geometry checks, not by a coarsened-field runtime comparison. This is labeled source-verified, not runtime-probed.

**Fix:** add a regression test that forces `maxGridMB` low enough to coarsen a persistable field, snapshots/deltas it, restores into a fresh world, and asserts `gridLiveChecksum` equality plus a single `GRID_LOD_DOWNGRADE` notice.

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Medium | `lodBriefingWarning`/`enforceLOD` dead; notice uses `entry.lodWarning` directly |
| F2 | Medium | `computeDirtyChunks` bench-only; live path uses `DirtyChunks.dirtyList()` |
| F3 | Medium | No structured LOD/dirty/delta telemetry in observation tools |
| F4 | Low | Bench still estimates 12 layers; live guard uses 27 |
| F5 | Low | Forced coarsened persisted replay not runtime-probed (source-verified only) |

## Blocker

None affecting the audit. Note the `bun test tests/unit/engine/grid-tick-wiring.test.ts` run took ~20 s and passed 17/17; no source file was modified.
