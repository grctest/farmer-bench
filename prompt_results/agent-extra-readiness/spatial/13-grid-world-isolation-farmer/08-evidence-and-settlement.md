# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year produce observable evidence that isolation holds, or is it only asserted in tests?

## Intended contract (docs)

`lat.md/design-decisions.md#Evidence over claims` (lines 37–41): publication requires collected artifacts, not prose. `lat.md/validity-evidence.md` (line 5) says evidence is collected and pinned. `lat.md/spatial-realism.md#Grid snapshots` (line 29) says snapshots round-trip rasters with a checksum; `lat.md/runner-internals.md#Results and provenance` (line 41) says result records carry provenance.

## What works

- **A seeded season produces real, changing raster evidence.** `season-probe.ts` drove `realism_v1` (`cellM:10`) from `createRun({seed:'1'})` through `advance_one_day`×365 on the public dispatcher: 1460 ticks (`ticksEqual1460:true`, `yearIndex:1`), store size 1 throughout, checksum `a9778d2b`→`635059e7`, zone moisture 139.379→80.028, final Night-close stats `cells:1620`, `dirtyBefore:2`, `checksum:'635059e7'`. This is observable state change, not a no-op.
- **Owner-scoped dirty versioning is real over the whole year:** session cache version/bumps 1095 with `lastBumpReason:'grid-tick:F-001'`; global cache bumps stayed 0; `bun scripts/bench/parallel-bench.ts` reported determinism 0/1/2/4/8 identical (`a5888f60`) and budgets true.
- The persistence path can capture grid truth per world: `session-commit.ts:25-31` → `snapshotSessionGrid` → grid snapshot records, and `dispatcher.ts#createSession:383-385` restores them into the new session's world. The machinery for season evidence exists.

## What is broken or missing for an AI agent

- **Isolation is asserted in tests, not evidenced in the season artifact.** `season-probe.ts` field `evidence`: `telemetryEqualsSessionCache:false`, `telemetryEqualsGlobalCache:true` — the manifest's `operatorTelemetry` (`season/attempt.ts:581`) records version 0/bumps 0 for the whole year while the session cache did 1095 bumps. No persisted artifact in this run records two sessions, their checksums, or their cache versions side by side.
- **`get_grid_status` never reports cache version/bumps** (`statusMentionsCacheVersion:false`) and `buildObservation` never mentions grid/cache (`observationMentionsCache:false`), so even a text-only agent mid-season cannot state that its cache is isolated from a peer's.
- **The schema for cross-world evidence does not exist.** `GridWorld` has no id (`grid-tick.ts:178-182`), `GridFieldEntry` has a checksum but no world/owner field (124-144), and `RollupCache` stats have no world dimension (`rollup-cache.ts:35-43`). Nothing to pin, so nothing can be collected (F1/F4).
- **Published grid helpers remain unwired in production:** `encodeFieldDelta` (`grid-tick.ts:1000`, named in `lat.md/spatial-realism.md#Grid truth`) has no live `src/` caller, as do `cachedFieldRollup` and `rollupCacheVersion`; a season cannot emit a replayable per-world raster delta through a public path.

## Fix

1. Change `sessionOperatorTelemetry` to `rollupCacheStats(session.gridWorld.rollupCache)` (F1), add a `grid` block with `worldId`, `seed::fieldId` store keys, checksum, and cache stats, and persist it in `season/attempt.ts:581`.
2. Refresh/read-time compute the checksum (Stage 4 fix 1) and add world/cache identity to `get_grid_status` (Stage 1 fix 1), so two seeded sessions can be compared directly through tools.
3. Wire `encodeFieldDelta`/`decodeFieldDelta` into `snapshotSessionGrid` (`session-commit.ts:25-31`) or remove the dead helper; add a two-session `--seed 1` integration test that asserts A/B checksum and cache-version independence both in-memory and in the persisted manifest.

## Evidence citations

`src/farmbench/runner/dispatcher.ts#sessionOperatorTelemetry:524-552`; `src/farmbench/season/attempt.ts:581`; `src/farmbench/engine/spatial/grid-tick.ts#GridWorld:178-182`, `#GridFieldEntry:124-144`, `#encodeFieldDelta:1000`; `src/farmbench/engine/spatial/parallel/rollup-cache.ts#RollupCache:35-43`, `#rollupCacheStats:78-94`; `src/farmbench/runner/session-commit.ts:25-31`; `season-probe.ts` fields `season.evidence`, `season.checkpoints`; `lat.md/design-decisions.md#Evidence over claims:37-41`.
