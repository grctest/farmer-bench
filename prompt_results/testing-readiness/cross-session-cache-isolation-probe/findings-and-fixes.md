# Findings and fixes - cross-session cache-isolation probe

Severity-ranked. No guard weakened, no fixture edited.

## F1 - HIGH: pending zone-commit deltas are process-global and keyed by run-local field/zone ids

- Where: `src/farmbench/engine/spatial/grid-tick.ts` - `pendingZoneCommitDeltas` (401), `queueZoneCommitDelta`, `drainZoneCommitDeltas`, `resetGridTickStore` (365-375).
- Why it matters: two sessions both have `F-001`/`Z-01`. A zone commit queued by session A can be drained by session B's next grid tick, applying A's nitrogen/pH/spray deltas to B's raster - a real cross-session state leak (not memo-only). A reset in one session clears another's queued work.
- Fix: move the pending deltas onto `GridWorld` (e.g. `world.pendingZoneDeltas`) and drain from the world the tick is using; make `resetGridTickStore` touch only the given world.

## F2 - MEDIUM: the default grid store is keyed only by `seed::fieldId`

- Where: `src/farmbench/engine/spatial/grid-tick.ts` - `gridStore` (350), `resolveStore` (352-357).
- Why it matters: session-backed callers are isolated by `createGridWorld`, but direct `createRun`/`endPhase` callers fall back to the shared map. Two concurrent runs with the same seed and field id share mutable `GridFieldEntry` rasters, so one run's in-place grid writes are visible to the other.
- Fix: require an explicit `GridWorld` on the tick path, or key the default store by run identity (catalog hash + opening hash) instead of seed alone; dispose entries when a run ends.

## F3 - MEDIUM: lens-seed profitability cache is keyed by seed only, forever

- Where: `src/farmbench/runner/scenario-library.ts` - `lensSeedProfitability` (852-865).
- Why it matters: the cached promise ignores catalog, run config and engine version, so a long-lived process that reloads a changed catalog can reuse a stale profitability decision for seed selection. It is harness-only (not settlement) but it decides which seed publishes lens evidence.
- Fix: key by `(seed, catalog.hash, engine version)` or scope the cache to one reference run.

## F4 - LOW: `lastStats` is module-global diagnostics

- Where: `src/farmbench/engine/spatial/grid-tick.ts` (last `gridFieldStats`).
- Why it matters: two sessions overwrite each other's stats; harmless for scoring but misleading in telemetry.
- Fix: read stats from the world (`world.lastStats`), as `createGridWorld` already stores.

## Checks that held

- Each session owns a `GridWorld` and its own `RollupCache` (`world-N` scope); zone means are keyed by scope, field, zone, layer, strip and version.
- Dirty-version bumps and `notifyZoneCommits` invalidate rather than serve stale values; hits are memo-only.
- RNG prefix/uniform caches are content-keyed and return identical bytes for identical coordinates.
- `StatementCache` is bound to one `Database` by `WeakMap`; the catalog cache is content-fingerprinted and immutable.
- `compareRunArchives` compares independently seeded runs by path/hash without executing them.
