# Findings and fixes — grid snapshot persistence and replay

Severity order: High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` probe executed in this re-run. `[SOURCE]` = direct read; `[RUNTIME]` = probe; `[ARTIFACT]` = checked-in file.

---

## F1 — High: public replay restores and reports but never resumes; the resume hook has no caller

**File/symbol:** `src/farmbench/cli/commands/replay.ts#runReplay:76-129` opens the store read-only, calls `gridSnapshotStatus:103` and `restoreGridSnapshotsForReplay:104`, and prints `gridReplay:{snapshotId, restoredFields, checksum}` (`:118-122`). `src/farmbench/runner/dispatcher.ts#createSession:369-397` accepts `options.gridSnapshots` and restores them into a new `gridWorld` (`:394-397`), but repo-wide grep finds no production caller passing that option (callers: `dispatcher-scripted.ts:78`, `personas.ts:429`, `lifecycle-drivers.ts:1145,1450`, `scripted.ts:268,1329`, `performance.ts:499` — none pass it). `[SOURCE]`

**`--seed 1` probe [RUNTIME]:** `restoreGridSnapshotsForReplay` after a real commit returned `restored:['F-001']` with `restoredEntryChecksum === record.checksum` (`abba862b`) and a live-world checksum (`362e6fae`) equal to `gridLiveChecksum(replay.world)`. No resumed season or final-`stateHash` comparison exists on the public path.

**Impact:** the persona's core question — do restored rasters and final `stateHash` match an uninterrupted season — is unanswered by the public surface; replay is a reporting operation, not gameplay. `lat.md/persistence-formats.md#Grid snapshots` overstates the guarantee.

**Fix:** add `farmbench replay --resume --until-day N`: read `readLatestGridSnapshots`, call `createSession(run, ..., {gridSnapshots})`, advance through the dispatcher, and emit `{resumedStateHash, uninterruptedStateHash, equal, restoredChecksum}`. No engine change is needed — the hook already exists.

---

## F2 — Medium: `get_grid_status` omits live Night/checksum/cache telemetry

**File/symbol:** `src/farmbench/tools/registry/grid.ts#liveGridSummary:39-75` returns `{cellM, checksum, moistureMm, zoneMoistureMm}` only when `context.gridWorld`, `context.seed`, and `context.rollupCache` are all present (`:43-49`), otherwise `null`. The payload (`:143-180`) has `grid`, `liveGrid`, `activeOrders`, `dirtyZones`, `snapshotLayers`, `snapshotId` but no `lastNightClosed`, q-day checksum, or cache version/bumps. `src/farmbench/persistence/grid-snapshots.ts#gridSnapshotStatus:127-153` exposes only snapshot id, layer and dirty-chunk ids. `[SOURCE]`

**`--seed 1` probe [RUNTIME]:** `get_grid_status` on a seeded realism run returned `dataKeys: ['grids','total','nextCursor','snapshotId']`, and the field row's `liveGrid` was `null` until a grid entry was allocated; even with an entry, no Night or cache fields are produced. `sessionOperatorTelemetry` (`dispatcher.ts:543-574`) does compute `{seed, rollupCache, spatial:{checksum, scopes}}`, but `tools/tool-codes.ts#withObservationRounds:114-128` adds only `rounds` to the agent payload.

**Impact:** an agent cannot verify from its briefing that a Night close landed or that a replay restored the correct raster, contrary to `lat.md/spatial-realism.md#Grid snapshots:33-37`.

**Fix:** extend `liveGridSummary` with `checksum: gridLiveChecksum(world)`, `lastNightClosed: entry.lastNightClosed`, `qDayChecksum: hashCells of qDay`, and `rollupCache: rollupCacheStats(context.rollupCache)`; include them whenever a world is attached.

---

## F3 — Medium: `encodeFieldDelta` and `computeDirtyChunks` are bench/test-only, not the persisted codec

**File/symbol:** `src/farmbench/engine/spatial/grid-tick.ts#encodeFieldDelta:1186-1210` is called only by tests (`tests/unit/engine/grid-tick-wiring.test.ts:430`, `tests/unit/engine/p1-spatial-realism.test.ts:220`); `src/farmbench/engine/spatial/parallel/snapshot-delta.ts#computeDirtyChunks:21-45` is called only by `scripts/bench/parallel-bench.ts:198,201` and `tests/unit/parallel-determinism.test.ts:91`. The live wire path is `#encodeRecordFieldDelta:1217-1245` via `persistence/grid-snapshots.ts:73`, and `decodeFieldDelta:1248-1279` is live via `restoreGridSnapshotsForReplay:177-182`. `[SOURCE][ARTIFACT]`

**`--seed 1` probe [RUNTIME]:** a real commit wrote 18 persisted layer rows, each with `chunkLens` and a `grid-chunk-delta-v1` delta; the 32-cell ramp codec probe was deterministic and round-trip exact. The bench-only helpers were not on that path.

**Impact:** two doc-named helpers are not what persists a field delta; `lat.md/spatial-internals.md#Delta encoding:43-45` names them as the replay path.

**Fix:** call `encodeFieldDelta` from `runner/session-commit.ts#snapshotSessionGrid:28-43` to produce the wire deltas directly, or remove it; relabel `computeDirtyChunks` as bench-only in the doc. Do not replace `DirtyChunks.dirtyList()` with fixed-size slices — 5/10 m edge chunks would break.

---

## F4 — Low: no snapshot/replay tool on the dispatcher

**File/symbol:** `src/farmbench/tools/registry/grid.ts#gridToolEntries:78-183` registers only `get_grid_status`; `src/farmbench/tools/registry.ts` has no `snapshot_grid`/`replay_grid`; `tools/input-schema-fallbacks.json` has no snapshot arguments. The only snapshot caller is internal (`runner/session-commit.ts:102`). `[SOURCE]`

**Impact:** the audit persona cannot take a mid-season snapshot through the public tool surface as section 3 assumes.

**Fix:** add a read-only `snapshot_grid` tool returning `{fieldId, checksum, snapshotId}` after commit and a `replay_grid` tool returning restored field ids and checksums (paired with F1's resume path).

---

## F5 — Low: prompt citation for `get_grid_status` is stale

**File/symbol:** the prompt names `src/farmbench/tools/registry/observability.ts`; the tool is `gridToolEntries` in `src/farmbench/tools/registry/grid.ts:78-183` with `// @lat: [[tool-plumbing#Grid observability tool#get_grid_status entry]]` at `:77`. `observability.ts` has field/zone tools but no `get_grid_status`. `[SOURCE]`

**Impact:** an auditor following the citation literally would report the tool as absent — a false negative.

**Fix:** update the prompt citation to `tools/registry/grid.ts#gridToolEntries` (prompts are read-only here; recorded, not edited).

---

## F6 — Low: content-addressed snapshot reuse skips grid re-persistence (by design, undocumented)

**File/symbol:** `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl:77-82` returns an existing `(run_id, tick, state_hash)` row id before `:103-105` persists grid snapshots. `[SOURCE]`

**`--seed 1` probe [RUNTIME]:** a `commitPhase` using an unchanged state left no new grid row and `gridEntryFor` returned `undefined` after replay; passing a state with `clock.ticks: 99` created the snapshot and one grid row. Same-state commits are the same frame, so this is not a defect — only an expectation trap.

**Fix:** document the reuse rule in `lat.md/persistence-formats.md#Grid snapshots` so "one grid row per phase commit" is not assumed.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | Public replay reports restored rasters but never resumes the season |
| F2 | Medium | `get_grid_status` omits live checksum, `lastNightClosed`, cache stats |
| F3 | Medium | `encodeFieldDelta`/`computeDirtyChunks` are bench/test-only |
| F4 | Low | No dispatcher tool triggers snapshot or replay |
| F5 | Low | Prompt's `observability.ts#get_grid_status` citation is stale |
| F6 | Low | Duplicate-state rows skip grid re-persistence (by design, undocumented) |

## Resolved / PASS since the stale audit (do not re-report as open)

1. **RESOLVED (stale Low F5)** — persisted replay is now runtime-confirmed, not only in-memory: 18 layer rows + deltas committed through `commitPhase`, `readLatestGridSnapshots` verified hash and order, `restoreGridSnapshotsForReplay` restored `F-001` with `restoredEntryChecksum === record.checksum`. `[RUNTIME]`
2. **PASS (re-verified)** — `snapshotFieldGrid/restoreFieldGrid` reject a tampered raster with `grid snapshot checksum mismatch` (`io.ts:123-129`). `[RUNTIME]`
3. **PASS (re-verified)** — forced 1 m → 10 m coarsened persisted replay restored checksum `95b3b00d` on both sides and preserved the mutated moisture cell (`probeCoarse.ts`). `[RUNTIME]`

## Blocker

None. All stores were `:memory:`; no workspace source, test, config, doc, golden artifact, or folder outside this output folder was modified.
