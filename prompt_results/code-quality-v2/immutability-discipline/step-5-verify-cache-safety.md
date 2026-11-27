# Step 5 — Verify cache safety

Confirm identity-keyed caches still key on state identity and return consistent
values for the same state object. Analysis-only: no code changed.

## Cache inventory (all keyed by state identity)

| Cache | Definition | Lookup / set |
|---|---|---|
| NAV | `src/farmbench/engine/facade.ts:39` `NAV_CACHE = new WeakMap<FarmState, RunNavSnapshot>()` | `src/farmbench/engine/facade.ts:318-328` `navSnapshot` gets/sets by `run.state` |
| Snapshot (dispatcher) | `src/farmbench/runner/dispatcher.ts:282-288` `snapshotCache.state` | `:560-577` `snapshotCached` compares `cached.state === session.run.state` |
| Tool names | `src/farmbench/runner/dispatcher.ts:290-294` `toolNameCache.state` | `:1531-1546` `availableTools` compares state identity (and phase) |
| Observations | `src/farmbench/engine/observe.ts:56` `OBSERVATION_CACHE = new WeakMap<FarmState, Map<…>>()` | `:92-110` `cachedObservation` keys outer map by `state` |
| Prompt bodies | `src/farmbench/providers/prompt.ts:335` `OBSERVATION_BODY_CACHE = new WeakMap<object, Map<string,string>>()` | `:419-429` keys by `session.run.state` |
| Reflection revisions | `src/farmbench/core/canonical.ts:15-27` `CANONICAL_STRING_CACHE` | `src/farmbench/runner/reflection.ts:45-63` `collectionRevision` keys `tracker.objectRevisions` by object identity |
| Catalog object graph | `src/farmbench/engine/state/catalog-reference.ts:35` `CATALOG_OBJECT_SETS` | `:37-45` keyed by catalog bundle identity |

All are consistent for the same state object and invalidated naturally when a
new state object is produced (step 2). `src/farmbench/runner/session-snapshot.ts:150`
additionally nulls the dispatcher snapshot cache after rollback, and
`:145-148` clears the roll-up cache so it cannot refer to rolled-back rasters.

## Drift worth recording

`src/farmbench/engine/facade.ts:343-345` `stateHash` now calls
`canonicalHashCached`, which at `src/farmbench/core/canonical.ts:47-55` simply
calls uncached `canonicalHash` ("no identity cache, so in-place mutations are
visible"). The `CANONICAL_STRING_CACHE` is now used only by reflection
(`src/farmbench/runner/reflection.ts:52`). There is no `SNAPSHOT_CACHE` WeakMap
in `facade.ts` in the current code — only `NAV_CACHE`. This is a defensive
change relative to the earlier audit and means a future in-place write would be
picked up by hashing but would still leave NAV/observation/prompt caches stale.

## Shared-reference gaps

- `src/farmbench/engine/facade.ts:334` — `snapshot()` returns
  `clock: run.state.clock` by reference; `src/farmbench/runner/dispatcher.ts:564`
  does the same in `snapshotCached()`. A caller that mutates the returned
  clock would mutate committed state behind every identity cache.
- `src/farmbench/engine/tick.ts:93` — `systemContext.completedClock =
  state.clock` shares the pre-tick clock with every tick system. Currently all
  systems only read it (grep found no `completedClock.<field> =`), but it is a
  latent write path into the previous state.

## Enforcement status

No `Object.freeze` / `Object.seal` is applied to `FarmState` anywhere in
`src/`. The five `Object.freeze` calls
(`src/farmbench/engine/application-constraints.ts:592`,
`src/farmbench/engine/market-sale-paths.ts:210`,
`src/farmbench/engine/credit.ts:340`,
`src/farmbench/engine/timing-curves.ts:713`,
`src/farmbench/tools/registry.ts:457`) are static config, not runtime state.
The only mutation-detection test,
`tests/unit/engine/state-immutability.test.ts:22-30`, deep-freezes state and
runs `endPhase` only; tool-handler paths are not frozen.

## Proposed changes

M-01 (gated deep-freeze + broader test), L-01 (clone clock in snapshot APIs),
and L-02 (clone/freeze `completedClock`) in `findings-and-fixes.md`. Text only.
