# Verification

## Fixed setup

Seed 1 and seed 2, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime
**not re-probed** (no dispatcher probe authorized; no provider, test runner, check chain or `lat` CLI was run).

## What was verified (source-verified)

- One `GridWorld` (and thus one `RollupCache`) per session:
  [[src/farmbench/runner/dispatcher.ts#createSession]] line 399; [[src/farmbench/engine/spatial/grid-tick.ts#createGridWorld]].
- Unique cache scope and scope-prefixed zone key:
  [[src/farmbench/engine/spatial/parallel/rollup-cache.ts#createRollupCache]],
  [[src/farmbench/engine/spatial/parallel/rollup-cache.ts#zoneKeyFor]].
- Dirty invalidation at the end of every grid tick:
  [[src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState]] lines 1269-1272.
- Session snapshot restore clears the roll-up entries:
  [[src/farmbench/runner/session-snapshot.ts]] line 147.
- Per-session dispatcher caches (`snapshotCache`, `toolNameCache`, `idempotency`) and stateless
  [[src/farmbench/core/canonical.ts#canonicalHash]].
- Pure archive comparison: [[src/farmbench/validity/bundles.ts#compareRunArchives]],
  [[src/farmbench/validity/bundles.ts#detectAdapterDrift]].

## What was NOT verified

- No interleaved two-session run was executed; isolation is proven from source structure, not observed values.
- Actual hash equality for identical seeds and divergence for different seeds (needs a run).
- Behavior across worker threads (each thread has its own module instance; not exercised).

## rg / grep queries used

- `globalRollupCache|cachedZoneMean|cachedFieldRollup|markRollupDirty|notifyZoneCommits|createRollupCache|rollupCache`
  over `src/farmbench` (`*.ts`) -> 40 matches.
- `createGridWorld|gridWorld:` in `src/farmbench/runner` -> dispatcher.ts:399.
- `Cache|cache` in `src/farmbench/runner/dispatcher.ts` -> 85 matches (all per-session or identity-keyed).
- `cachedFieldRollup` -> definition only (no caller).

## Evidence summary

| Claim | Class | Location |
|---|---|---|
| Per-session grid world | source-verified | dispatcher.ts:399 |
| Unique scope in key | source-verified | rollup-cache.ts:117-125 |
| Every-tick invalidation | source-verified | grid-tick.ts:1269 |
| Restore clears cache | source-verified | session-snapshot.ts:147 |
| Global singleton fixed scope | source-verified | rollup-cache.ts:188 |
| Process-wide invalidation | source-verified | rollup-cache.ts:196-200 |
| Pure archive comparison | source-verified | bundles.ts:29 |

No committed-artifact or runtime-probed evidence was available for this prompt.

## Enhancement pass

- Re-verified: per-session `GridWorld` (`dispatcher.ts:399,1446-1447`), unique scope and
  key shape (`rollup-cache.ts:54-67,117-125`), global singleton (`rollup-cache.ts:188`),
  process-wide `notifyZoneCommits` (`rollup-cache.ts:196-200`; caller
  `scheduler/index.ts:1096`), unpruned WeakRef registry (`rollup-cache.ts:49,65,70-77`),
  every-tick invalidation (`grid-tick.ts:1269-1272`), batch restore cache clear
  (`session-snapshot.ts:145-150`).
- Newly verified: `lastGridTickStats` is module-global (`grid-tick.ts:274,1273`) and is
  read into `get_grid_status` output (`grid.ts:95,104-120`) - NEW-01.
- Corrected: `cachedFieldRollup` is exercised by
  `tests/unit/parallel-rollup-cache.test.ts:16,97,108`, not "only in its own module";
  it still has no production caller.
- Improved fix: CS-2 requires threading `rollupCache` through
  `SchedulerSystemOptions` (`scheduler/index.ts:2069-2076`) from
  `createStandardSystems` (`systems.ts:172-184`), because the scheduler has no session
  reference (`scheduler/index.ts:190-195`).
- Not re-verified: an actual interleaved two-session run, hash equality/divergence, or
  worker-thread behavior. Runtime not re-probed.
- Evidence classes: source-verified only. Counts: confirmed 4, corrected 1,
  invalidated 0, new 1.
