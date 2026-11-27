# Findings and fixes — grid snapshot persistence and replay

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher/CLI probe that produced the observed result. Probe outputs are summarized in [README.md](README.md).

---

## F1 — Critical: persisted replay has no live caller; the grid record is write-only in production

**File/symbol:** `src/farmbench/persistence/grid-snapshots.ts#readLatestGridSnapshots:36` and `src/farmbench/persistence/run-store.ts#readLatestGridSnapshots:569`. Repo-wide grep finds consumers only in `tests/unit/persistence/run-store.test.ts:440`. The replay seam `src/farmbench/runner/dispatcher.ts#SessionOptions.gridSnapshots:235` is applied at `#createSession:384` via `restoreFieldGrid`, but no production call site passes it: `src/farmbench/season/attempt.ts:421` calls `createSession(run, undefined, {runId, store}, {inspectionProbability, horizonEndAbsoluteDay, observability})` with no `gridSnapshots`; CLI/scripted/play/persona/lifecycle callers omit it too.

**Live-caller chain (write side, for contrast):** `invokeTool` (`dispatcher.ts:803`) → `end_phase` → `commitSessionPhase` (`src/farmbench/runner/phase-advance.ts:147` → `src/farmbench/runner/session-commit.ts:61`) → `store.commitPhase` (`src/farmbench/persistence/run-store.ts:488`) → `commitPhaseImpl:1128` → `writeSnapshotImpl` (`src/farmbench/persistence/snapshot-storage.ts:64,96`) → `persistGridSnapshots` (`grid-snapshots.ts:9`). There is no corresponding read-side chain.

**`--seed 1` probe:** with the seam manually wired, full-season replay is correct (`.probe-s08-year.ts`: `finalStateHashMatch: true`, `finalGridChecksumMatch: true`, hash `f4f66a3b…` at tick 1460), and `farmbench replay <dir>` emits no grid keys — proving the correctness exists only when the audit supplies the missing link.

**Impact:** `lat.md/spatial-realism.md#Grid snapshots:27` — "persisted beside farm state so realism replay can restore rasters exactly" — is untrue on every shipped path. An agent cannot stop, read the newest persisted record, and replay through public tools.

**Fix:** add a `replay_from_grid_snapshot` dispatcher tool in `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` that calls `store.readLatestGridSnapshots(runId)` and builds a session with `{gridSnapshots}`; wire the same helper into `src/farmbench/cli/commands/replay.ts#runReplay` behind `--restore-grid`; add a regression test that the public surface reproduces the probe's `f4f66a3b…` replay result.

---

## F2 — High: `encodeFieldDelta` throws on a fresh grid and has zero callers

**File/symbol:** `src/farmbench/engine/spatial/grid-tick.ts#encodeFieldDelta:1000` / `#decodeFieldDelta:1038`, delegating to `src/farmbench/engine/spatial/parallel/snapshot-delta.ts#encodeDelta:48` (failing arithmetic at line 61). `encodeFieldDelta` packs only dirty-chunk cells (`grid-tick.ts:1014-1024`) into `packed`, then calls `encodeDelta(packed, packedIds=[0..n-1], CHUNK_CELLS²)`; the codec treats each id as a full-grid linear offset, so `curr.length - chunkId * chunkCells` becomes negative.

**Live-caller chain:** none. Repo-wide grep finds `encodeFieldDelta`/`decodeFieldDelta` only at their definitions/comments in `grid-tick.ts:984,1000,1038`. `lat.md/spatial-realism.md#Grid truth:17` nevertheless names it the replay delta encoder; `lat.md/spatial-internals.md#Delta encoding:31-35` describes the codec contract.

**`--seed 1` probe:** `.probe-s08-core.ts` on a freshly allocated `F-001` world (1620 cells, 18 layers) → `delta.error: "RangeError: length cannot be negative"`; dirty-chunk sorting and payload determinism could not be observed because no payload is produced.

**Impact:** the field-level delta encoding documented for replay is both broken and advisory; a "published helper with no caller" that also crashes if called.

**Fix:** change the wrapper to pass the full layer array with translated linear dirty ids, or add a packed-array codec that uses `chunkLens` instead of `id * chunkCells`; wire the corrected helper into `src/farmbench/runner/session-commit.ts#snapshotSessionGrid:21` and add a determinism/regression test; update the docs if it remains advisory.

---

## F3 — High: the documented CLI realism path commits no grid snapshots

**File/symbol:** `src/farmbench/cli/commands/run.ts#runRunCommand:72` delegates to `src/farmbench/runner/dispatcher-scripted.ts#runDispatcherNoopYears` / `src/farmbench/runner/scripted.ts#runScriptedFarmYears` and never calls `createManagedRun` or `createSession` with persistence. The only production persistence wiring is `src/farmbench/season/attempt.ts#createManagedRun:407` and `#createSession:421`.

**Live-caller chain:** `README.md:43-45` → `bun run farmbench run --ruleset realism_v1 --cellM 10` → `runRunCommand` → no `openRunStore` / no `SessionPersistence`, so `src/farmbench/runner/session-commit.ts#commitSessionPhase:61` early-returns at line 69 (`if (session.persistence === undefined) return;`) and no grid rows are written.

**`--seed 1` probe:** `bun run farmbench run --seed 1 --ruleset realism_v1 --cellM 10` → `steps: 1460`, `finalHash: f4f66a3b…`, and SQLite file count unchanged (7 before, 7 after under `FARMBENCH_DATA_DIR`).

**Impact:** a persona following the project README cannot produce a single persisted grid record; the entire snapshot→replay loop is unreachable from the default, provider-free tool surface.

**Fix:** open a managed run in `runRunCommand` when `--ruleset realism_v1` is selected (or add `--persist`), build a session with `{runId, store}`, and print the committed `snapshotId`/grid-row count; document the new flag in `README.md` and `lat.md/cli-and-operations.md#Command surface`.

---

## F4 — Medium: orientation exposes a live checksum but no snapshot id or replay path

**File/symbol:** `src/farmbench/tools/registry/observability.ts#liveGridSummary:396` publishes `checksum`; `#getGridStatus:405` is the only grid read tool. `src/farmbench/engine/observe.ts#buildObservation` has no grid-snapshot field; `src/farmbench/tools/registry.ts#TOOL_REGISTRY:359` has no snapshot/replay tool; none of the public barrels export the grid snapshot helpers.

**Live-caller chain:** `buildObservation` ← `invokeTool('get_observation')` and `providers/prompt.ts#buildDayPrompt`; `get_grid_status` ← `TOOL_REGISTRY` ← dispatcher. Neither reaches `readLatestGridSnapshots`.

**`--seed 1` probe:** `.probe-s08-core.ts`: `observationMentionsGridSnapshot: false`, `gridSnapshotReplayTools: ['get_grid_status','report_grid_outage']` (both false positives); `.probe-s08-orient.ts`: six invented snapshot/replay tool names all rejected, `firstGrid.liveGrid: null` before the first tick.

**Impact:** the agent can see a raster checksum only after allocation and cannot discover what it is checksummed against, which snapshot is newest, or how to replay it — violating the orientation guarantee implied by `lat.md/tools.md#Observations`.

**Fix:** add `get_grid_snapshots` (read-only) to `observabilityToolEntries`, add a `gridSnapshots` slice to `buildObservation`, and re-export the helpers from `src/farmbench/public/persistence.ts` with a regenerated API manifest.

---

## F5 — Medium: `farmbench replay` ignores grid records entirely

**File/symbol:** `src/farmbench/cli/commands/replay.ts#runReplay:72` reads `store.readRun`, `listDayLogs`, `listSnapshots`, and `readRunScore` only; `src/farmbench/runner/replay-cursor.ts#openReplayCursor` walks state snapshots, not `grid_snapshot` rows (`src/farmbench/persistence/grid-snapshots.ts:36` is not imported).

**Live-caller chain:** `src/farmbench/cli.ts#runCli` → `runReplay` → `withSingleRun` → `openRunStore` → state-only reads; no call to `RunStore.readLatestGridSnapshots` (`run-store.ts:569`).

**`--seed 1` probe:** `bun src/farmbench/cli.ts replay <s08-year-A run dir>` → top-level keys `catalogHash,createdAt,dayLogs,kind,runId,schemaVersion,score,snapshots,status`; zero grid keys; the same run's SQLite holds 3 retained `grid_snapshot` rows from the full-season probe.

**Impact:** `lat.md/cli-commands.md#Replay, timeline, and diff:19-23` ("Replay walks snapshots") omits the grid truth that `lat.md/persistence.md#Run store:5` says every commit binds; the public evidence artifact cannot show raster fidelity.

**Fix:** extend `runReplay` with `--restore-grid`, emit `gridChecksumsByField` and the restored checksum, and add a CLI regression test asserting the flag changes output for a grid-bearing run.

---

## F6 — Low: grid persistence is nightly with a 730-snapshot retention and no LOD-aware byte bound

**File/symbol:** `src/farmbench/season/attempt.ts:416-417` sets `snapshotMode: 'nightly'`, `snapshotRetention: 730`; `src/farmbench/persistence/grid-snapshots.ts#persistGridSnapshots:20` stores a full canonical raster record per field per snapshot; `src/farmbench/persistence/migrations.ts:173-186` (v9) defines the table with no size column.

**Live-caller chain:** `createManagedRun` (`attempt.ts:407`) → `openRunStore` → `commitPhaseImpl` (nightly cadence at `run-store.ts:1146`) → `writeSnapshotImpl` (`snapshot-storage.ts:64,96`) → one ~181 KB row per field per night.

**`--seed 1` probe:** `.probe-s08-commit.ts` measured `json_len` 181488–182448 bytes per row; a full realism season would accumulate ~66 MB of grid JSON per field before pruning, while `lat.md/design-decisions.md#Resource discipline:49-53` promises bounded grids and retention.

**Impact:** large realism attempts can bloat SQLite; `lat.md/spatial-internals.md#Delta encoding` describes a compact delta that is not used (F2), so the bound relies only on retention.

**Fix:** persist `encodeFieldDelta` payloads (after F2) beneath a configurable byte cap, lower the default retention for grid rows, and add a storage-budget probe to `src/farmbench/validity/performance.ts#runPerformanceProfile`.

---

## F7 — Low: documentation names a non-functional helper and carries stale symbol locations

**File/symbol:** `lat.md/spatial-realism.md#Grid truth:17` states `encodeFieldDelta` "encodes field-level chunk deltas for replay" though F2 shows it throws and has no caller. `lat.md/tool-domains.md#Schema fallbacks:35` cites `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor:240` / `#toolArgSchema:253`, but the live definitions are at lines 389 and 574.

**Live-caller chain:** documentation-only; the referenced functions are live via `src/farmbench/tools/registry.ts:11`, but the cited locations and the replay claim no longer match implementation.

**`--seed 1` probe:** `.probe-s08-core.ts` reproduced the `encodeFieldDelta` failure; direct symbol lookup confirmed the line drift in the live tree.

**Impact:** a source-reading agent is told to trust a broken replay encoder and may waste rounds chasing stale line numbers.

**Fix:** after fixing F2, update `lat.md/spatial-realism.md#Grid truth` to state whether the delta is on the persisted path; refresh the `input-schema-fallbacks` anchors via `lat locate` and run `lat check`.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | Persisted replay has no live caller; `readLatestGridSnapshots` is test-only and no production `createSession` receives `gridSnapshots` |
| F2 | High | `encodeFieldDelta` throws `length cannot be negative` on a fresh grid and has zero callers |
| F3 | High | `farmbench run --ruleset realism_v1` writes zero SQLite/grid rows |
| F4 | Medium | No snapshot id, replay tool, or public API export; only a live checksum is visible |
| F5 | Medium | `farmbench replay` emits no grid fields despite retained grid rows |
| F6 | Low | Full-raster grid rows persisted nightly with retention 730; no delta/byte bound |
| F7 | Low | Docs name a broken replay encoder and cite stale fallback line numbers |
