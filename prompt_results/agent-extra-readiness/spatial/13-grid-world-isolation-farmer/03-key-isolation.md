# 03 — Key isolation

## Question

Do rasters key by `seed::fieldId` so equal seeds in different worlds cannot
collide?

## Design docs

- `lat.md/spatial-realism.md#Grid truth` — "keyed by `seed::fieldId`".
- `lat.md/architecture.md#Run lifecycle` — worlds are per run.

## Source trace

- `src/farmbench/engine/spatial/grid-tick.ts#storeKey` produces
  `${seed}::${fieldId}` (around line 600).
- `gridStore` is a process-global `Map` used only as the default when no world
  is supplied (`grid-tick.ts:366–373`).
- `ensureFieldGrid` writes into `resolveStore(input.world)` (`grid-tick.ts:735–810`);
  `gridEntryFor` reads from `resolveStore(world)` (`grid-tick.ts:811–816`).
- Therefore the identical key text cannot collide across different worlds: each
  `GridWorld` has its own `Map`.

## Probe (seed 1)

After four interleaved phase ticks in each of two sessions:

```text
keysA: ["1::F-001"]
keysB: ["1::F-001"]
sameKeyText: true
sameStoreObject: false
globalStoreHasEntryAfterTick: false
```

The same key text exists in two independent maps; neither the shared global map
nor the other session's map is used.

## What works

- Per-world key isolation holds for rasters, checksums, snapshots and
  `gridEntryFor` reads.
- `pendingZoneCommitDeltasByWorld` exists (`grid-tick.ts:421–447`) and a
  world-scoped delta does not reach another world
  (`tests/unit/grid-audit-fixes.test.ts:435–465`).

## What is broken or missing

- **F-01 (High):** the key isolation does **not** cover the live
  zone-commit delta path. `pendingZoneCommitDeltas` is a shared map keyed only
  by `fieldId::zoneId`; live callers queue into it without a world scope
  (`crop-zone-commit.ts:2042`, `2051`) and `drainZoneCommitDeltas` always
  includes it (`grid-tick.ts:481`). Any session ticking the same `fieldId`
  consumes another session's pending delta (probe: E mean N `96.03 → 146.09`).

## Fix

- Add a scope parameter to the zone-delta queue path from the scheduler and
  stop draining the global map when a world is supplied (F-01 in
  [findings-and-fixes.md](findings-and-fixes.md)).
- Add a test covering the live `applyZoneDECommit` → `queueZoneCommitDelta`
  call shape with two worlds sharing `F-001`.
