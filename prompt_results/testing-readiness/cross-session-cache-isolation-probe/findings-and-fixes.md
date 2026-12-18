# Findings and fixes - cross-session cache-isolation probe

Ranked by severity, derived from current source and current probes. No guard was
weakened, no fixture edited. Prior reports in this folder were read as leads only; the
grid/rollup cache and the default-store findings reproduce, the reset side effect is
now scoped to the process-global queue, and no prior finding was resolved by the
current code except as noted.

## F1 - HIGH: pending zone-commit deltas are unscoped and drained by any world on the same field id

- **Where**: `src/farmbench/engine/crop-zone-commit.ts#queueZoneRasterDeltas` calls
  `queueZoneCommitDelta(delta)` with no scope (1590, 1599);
  `src/farmbench/engine/spatial/grid-tick.ts#drainZoneCommitDeltas` (470-491) always
  drains the unscoped map, from both the Night path (1697) and the ordinary tick
  (1818); `#resetGridTickStore` clears the global and seed maps even when given a
  world (373-380).
- **Evidence**: runtime-probed. Two worlds on one opening run; queueing one unscoped
  `+50 kg/ha` N delta for `F-001`/`Z-01` raised the first ticking world's zone mean by
  50.0000000166 and left the second untouched. `resetGridTickStore(worldE)` then
  cleared the queue so a later delta reached neither world.
- **Why it matters**: this is live state, not a memo. Session A's zone commit
  (fertilizer, lime, spray deposit) can be applied to session B's raster, changing B's
  burn/quality/NAV; A silently loses the commit. Field and zone ids are run-local and
  identical across runs (`F-001`, `Z-01`), so collisions are the norm when two
  sessions interleave in one process. `resetGridTickStore` is a test helper with no
  production caller, but it can discard another session's queued work.
- **Exact fix**: thread the session's `GridWorld` (or the seed scope) into
  `writeZonePlots`/`queueZoneRasterDeltas` and call
  `queueZoneCommitDelta(delta, world)`; in `drainZoneCommitDeltas` drain only the
  passed world's map when a world is supplied (never the unscoped map), and make
  `resetGridTickStore(world)` clear only that world's map. Keep the unscoped map for
  legacy direct callers only.
- **Regression scenario**: positive - session A queues a commit, session B ticks
  `F-001` first; B's zone mean must be unchanged and A's next tick must apply +50.
  Negative - a single session with no world still applies its own queued commit.

## F2 - MEDIUM: the default grid store is keyed only by `seed::fieldId`

- **Where**: `src/farmbench/engine/spatial/grid-tick.ts` - `gridStore` (360),
  `resolveStore` (363-367), `storeKey` (597-600); `ensureFieldGrid` reads it at 759.
- **Evidence**: runtime-probed. Two no-world ticks returned the same
  `GridFieldEntry` object and a raster mutation through the first handle was visible
  through the second.
- **Why it matters**: `createSession` isolates callers by giving each a world, but
  direct `createRun`/`endPhase` callers pass none (`src/farmbench/engine/agronomy.ts`,
  2261-2265). Two concurrent runs on the same seed and field id share mutable rasters,
  so one run's grid writes are visible to the other. Different seeds are separated,
  which hides the issue in most tests.
- **Exact fix**: require an explicit `GridWorld` on the live tick path (create one per
  run in `createRun`/`endPhase`), or key the fallback store by run identity (catalog
  hash + opening state hash) instead of seed alone, and dispose entries when a run
  ends.
- **Regression scenario**: positive - two same-seed direct runs ticked alternately
  must have different store entries and independent rasters. Negative - a single run
  keeps its grid across ticks.

## F3 - LOW: the lens-seed profitability memo is process-global, seed-keyed and never evicted

- **Where**: `src/farmbench/runner/scenario-library.ts` - `lensSeedProfitability`
  (853), `lensSeedProfitful` (856-864), `selectLensCounterfactualSeed` (867-872).
- **Evidence**: source-verified; not runtime-probed (it runs a full scripted year per
  seed, which the brief forbids).
- **Why it matters**: the cached promise ignores catalog hash, run config and engine
  version. A long-lived process that reloads a changed catalog can reuse a stale
  profitability decision and publish lens evidence on the wrong seed. It is
  harness-only (never settlement) but it decides which seed is published.
- **Exact fix**: key by `(seed, catalog.hash, ENGINE_VERSION)` or scope the cache to
  one reference run and clear it between runs.
- **Regression scenario**: positive - change the catalog, reselect; the memo must
  miss. Negative - reselecting with the same catalog returns the cached promise.

## F4 - INFO: `lastStats` is module-global diagnostics written by every tick

- **Where**: `src/farmbench/engine/spatial/grid-tick.ts` - `lastStats` (322),
  `lastGridTickStats` (329-333), write at 1859.
- **Evidence**: source-verified.
- **Why it matters**: the read path prefers `world.lastStats`, but the global write is
  still overwritten by whichever session ticked last, so no-argument telemetry can
  report another session. It cannot change a hash or a score.
- **Exact fix**: write only `world.lastStats` when a world is supplied, leaving the
  legacy global for no-world callers.
- **Regression scenario**: positive - two worlds tick; each `lastGridTickStats(world)`
  returns its own rows. Negative - no-world callers still get the legacy view.

## F5 - INFO: the live-cache `WeakRef` registry grows without bound

- **Where**: `src/farmbench/engine/spatial/parallel/rollup-cache.ts` - `liveCaches`
  (37), push at 55, scan at 60-67.
- **Evidence**: source-verified.
- **Why it matters**: `WeakRef`s do not retain their caches, but the array retains one
  `WeakRef` per `createRollupCache` call for the process lifetime (plus the global
  cache). A long-running server that opens a session per job accumulates entries
  indefinitely; `notifyZoneCommits` then walks all of them.
- **Exact fix**: compact dead refs during `liveRollupCaches()` (e.g. filter in place
  when the dead count exceeds a small threshold).
- **Regression scenario**: positive - create/drop many caches; registry size stays
  bounded. Negative - a live cache is still found after compaction.

## Checks that held

- Each session owns a distinct `GridWorld` and `RollupCache` (`world-N` scope).
- Zone means are keyed by scope, grid identity, geometry, strip set and dirty version;
  a mutation in one world was not returned by another world's cache.
- Dirty-version bumps and `notifyZoneCommits` invalidate rather than serve stale
  values; hits are memo-only.
- RNG prefix/uniform caches are bounded and content-keyed.
- `canonicalHash` is uncached; the cached serializer is a `WeakMap` with an opt-in
  mutation-verification mode; the dispatcher hashes envelopes uncached.
- Dispatcher snapshot/tool-name caches are per `ToolSession`; `StatementCache` is a
  per-`Database` `WeakMap`; catalog bundles are frozen and content-fingerprinted.
- Same-seed runs reproduced one state hash in-process; seed 2 diverged.
- `compareRunArchives` compares independently seeded runs by path/hash without
  executing them.
