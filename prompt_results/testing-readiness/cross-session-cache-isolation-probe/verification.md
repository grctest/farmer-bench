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
