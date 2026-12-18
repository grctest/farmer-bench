# Stage 6 — Dirty signalling

**Question (prompt §3.6 / §4):** does a tick or zone commit bump only the owning world's cache
version and clear its entries? Do `markRollupDirty` / `applyGridTickToState` use `world.rollupCache`
rather than the global singleton?

## Intended design (committed-doc)

- `lat.md/spatial-realism.md#Parallel determinism and caching`: `applyGridTickToState` bumps the
  world cache at tick end with reason `tick:<phase>:<day>` only when rasters actually changed;
  `notifyZoneCommits` bumps every live world-scoped cache on a real zone commit "keeping session
  caches from sharing stale means".

## Source-verified: tick path is correct

`grid-tick.ts#applyGridTickToState` tracks `rasterChanged` and at tick end does
(`grid-tick.ts:1851-1858`):

```ts
if (rasterChanged) {
  markRollupDirty(
    options.world?.rollupCache ?? globalRollupCache,
    `tick:${clock.phase}:${clock.day}`,
  );
}
```

So with a production world (always passed via `agronomy.ts:2261-2265`), the bump targets
**`world.rollupCache`**, not the global singleton. Only its `version`/`bumps`/`entries` change;
engine state/hashes are untouched (`rollup-cache.ts:79-85`). This matches the doc claim and the
prompt's suspected seam #6 is satisfied on the tick path.

## Source-verified: zone-commit path is cross-world by design

`rollup-cache.ts#notifyZoneCommits(committedZoneCount)` (`rollup-cache.ts:210-214`) iterates
`liveRollupCaches()` — which includes `globalRollupCache` and every live world cache — and calls
`markRollupDirty(cache, 'zone-commits:N')` on **all** of them. Live caller:
`scheduler/index.ts:1182` inside the scheduler system, which holds no session/world reference (the
doc acknowledges this: "scheduler holds no session reference, so this invalidates the global cache
and every live world-scoped cache").

Consequence for the persona: session A commits a zone → session B's cache version increments and B's
entries are cleared. B recomputes the same correct value (no hash change), but the cache telemetry at
`tools/registry/grid.ts:122-126` and `sessionSpatialTelemetry` shows a bump in B caused by A. That
violates the stage-6 requirement that a commit bump only the owning world's cache.

The unit test only checks that `notifyZoneCommits(2)` bumps the **global** cache
(`tests/unit/parallel-rollup-cache.test.ts:112-118`); it never asserts that a second world cache is
left untouched.

## Source-verified: version/entries semantics

- `markRollupDirty` clears entries and increments `version` (`rollup-cache.ts:79-85`); a clean or
  Night tick with no raster writes leaves warmed means valid (`grid-tick.ts:1851-1853`).
- `restoreSessionMutable` clears the session cache entries after a rollback
  (`session-snapshot.ts:141-147`) but does not bump version or clear pending deltas.

## How to fix

- Give `notifyZoneCommits` an optional scope: `notifyZoneCommits(count, cache?)`. When a world cache
  is supplied, bump only that cache; keep the global fan-out as the no-world fallback. Thread
  `session.gridWorld.rollupCache` from the dispatcher into the scheduler system options (the
  scheduler already receives a context; add a `rollupCache` field) and pass it at
  `scheduler/index.ts:1182`.
- Add a regression assertion that a zone commit in session A leaves B's `rollupCacheStats.version`
  and `.bumps` unchanged.

**Findings:** F4 (Low). (The no-world global fallback that shares the singleton is F5, Low.)
