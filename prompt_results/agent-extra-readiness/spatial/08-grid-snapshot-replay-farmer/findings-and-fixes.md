# Findings and fixes — grid snapshot persistence and replay

Severity order: High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a `--seed 1` probe actually executed today (see [README.md](README.md)). `[SOURCE]` = direct read; `[PROBE]` = executed.

---

## F1 — High: public replay restores and reports but never resumes the season

**File/symbol:** `src/farmbench/cli/commands/replay.ts:82-129` opens the store read-only, calls `gridSnapshotStatus` and `restoreGridSnapshotsForReplay`, and prints `gridReplay:{snapshotId, restoredFields, checksum}`. `src/farmbench/runner/dispatcher.ts#createSession:367-419` accepts `options.gridSnapshots` and restores them into a new `gridWorld` (`:391-394`), but repo-wide grep finds no production caller supplying that option.

**`--seed 1` probe:** `restoreGridSnapshotsForReplay` after a real commit returned `restored:['F-001']` and a checksum equal to the pre-snapshot live world. No resumed 365-day run or final-`stateHash` comparison was performed because the public path does not tick after restore.

**Impact:** the persona's core question — do restored rasters and final `stateHash` match an uninterrupted seeded season — is unanswered by the public surface. The "replay" is a reporting operation, not a replay of gameplay. `lat.md/persistence-formats.md#Grid snapshots:49-55` overstates the guarantee.

**Fix:** add `farmbench replay --resume --until-day N`: build a session with `{gridSnapshots: readLatestGridSnapshots(...)}`, advance through the dispatcher, and emit `{resumedStateHash, uninterruptedStateHash, equal, restoredChecksum}`. Wire `createSession`'s existing option into it — no engine change needed.

---

## F2 — Medium: `get_grid_status` omits live checksum/lastNightClosed and all cache telemetry

**File/symbol:** `src/farmbench/tools/registry/grid.ts:39-75` (`liveGridSummary`) returns `{cellM, checksum, moistureMm, zoneMoistureMm}` only if `context.gridWorld`, `context.seed`, and `context.rollupCache` are all present; otherwise `null`. The tool payload (`:143-180`) has `grid`, `liveGrid`, `dirtyZones`, `snapshotLayers`, `snapshotId` but no `lastNightClosed`, no q-day checksum, no `rollupCache.version/bumps`. `persistence/grid-snapshots.ts#getGridStatus:127-156` exposes only snapshot id, layer and dirty chunk ids.

**Impact:** an agent cannot verify from its briefing that a Night close landed or that a replay restored the correct raster (`lat.md/spatial-realism.md#Grid snapshots:33-37` promises observable fidelity).

**Fix:** extend `liveGridSummary` with `checksum: gridLiveChecksum(world)`, `lastNightClosed: entry.lastNightClosed`, `qDayChecksum: hashCells of qDay`, and `rollupCache: rollupCacheStats(context.rollupCache)`; include them unconditionally when a store/world is attached.

---

## F3 — Medium: `encodeFieldDelta` and `computeDirtyChunks` are bench/advisory-only

**File/symbol:** `src/farmbench/engine/spatial/grid-tick.ts#encodeFieldDelta:1186-1210` has no caller; `src/farmbench/engine/spatial/parallel/snapshot-delta.ts#computeDirtyChunks:21-45` is called only from `scripts/bench/parallel-bench.ts:198,201`. The live persisted wire path is `#encodeRecordFieldDelta:1217-1245` via `persistence/grid-snapshots.ts:73`; `decodeDelta` is live via `grid-tick.ts:1260`.

**`--seed 1` probe:** SQLite commit produced 18 persisted layer rows with dirty chunk ids; the bench-only helpers were not on that path. Direct codec probe: dirty `[0,6]`, checksum `23441a3e`, deterministic and round-trip exact.

**Impact:** two doc-named helpers are not what persists a field delta; `lat.md/spatial-internals.md#Delta encoding:43-45` names them as the replay path.

**Fix:** call `encodeFieldDelta` from `snapshotSessionGrid` to produce the wire deltas directly (replacing `encodeRecordFieldDelta`) or remove it; either route `computeDirtyChunks` into grid-tick dirty detection or mark it bench-only in the doc.

---

## F4 — Low: no snapshot/replay tool on the dispatcher

**File/symbol:** `src/farmbench/tools/registry/grid.ts:78-183` registers only `get_grid_status`; `src/farmbench/tools/registry.ts` has no `snapshot_grid`/`replay_grid`. `tools/input-schema-fallbacks.json` has no snapshot arguments.

**Impact:** the audit persona cannot take a mid-season snapshot through the public tool surface as section 3 of the prompt assumes; the only snapshot caller is internal (`runner/session-commit.ts:102`).

**Fix:** add a read-only `snapshot_grid` tool returning `{fieldId, checksum, snapshotId}` after commit and a `replay_grid` tool returning restored field ids and checksums (paired with F1's resume path).

---

## F5 — Low: prompt citation for `get_grid_status` is stale

**File/symbol:** the prompt names `src/farmbench/tools/registry/observability.ts`; the tool is actually in `src/farmbench/tools/registry/grid.ts:78-183` (`// @lat: [[tool-plumbing#Grid observability tool#get_grid_status entry]]` at `:77`).

**Impact:** an auditor following the citation literally would report the tool as absent, a false negative.

**Fix:** update the prompt/citation to `tools/registry/grid.ts#gridToolEntries`; keep `lat.md/tool-plumbing.md` as the doc anchor.

---

## F6 — Low: content-addressed snapshot reuse skips grid re-persistence by design

**File/symbol:** `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl:77-82` returns an existing `(run_id, tick, state_hash)` row id before `:103-105` persists grid snapshots.

**`--seed 1` probe:** a duplicate `commitPhase` with the opening state left grid rows at 1; only the advanced state created a new grid row.

**Impact:** not a defect (grid records are bound to the newest snapshot id and a repeated state is the same frame), but an auditor expecting one row per commit would misread it. No agent-visible confusion because status reports the bound snapshot id.

**Fix:** document the reuse rule in `lat.md/persistence-formats.md#Grid snapshots` so "one row per phase commit" is not assumed.

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | Public replay reports restored rasters but never resumes the season |
| F2 | Medium | `get_grid_status` omits live checksum, `lastNightClosed`, cache stats |
| F3 | Medium | `encodeFieldDelta`/`computeDirtyChunks` are not on the persisted path |
| F4 | Low | No dispatcher tool triggers snapshot or replay |
| F5 | Low | Prompt's `observability.ts#get_grid_status` citation is stale |
| F6 | Low | Duplicate state rows skip grid re-persistence (by design, undocumented) |

## Blocker

None. All probes ran; temp SQLite directories were removed and no workspace source/doc/golden file was modified.
