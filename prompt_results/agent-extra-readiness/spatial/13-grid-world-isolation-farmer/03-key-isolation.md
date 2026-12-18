# Stage 3 — Key isolation

**Question (prompt §3.3):** do rasters key by `seed::fieldId` so equal seeds in different worlds
cannot collide?

## Intended design (committed-doc)

- `lat.md/spatial-realism.md#Grid truth`: each run owns a world keyed by `seed::fieldId`.
- `lat.md/spatial-realism.md#Parallel determinism and caching`: memo keys carry cache scope/version.

## Source-verified key chain

- `grid-tick.ts#storeKey(seed, fieldId)` returns `` `${seed}::${fieldId}` `` (`grid-tick.ts:597-600`).
- `grid-tick.ts#ensureFieldGrid` computes `key = storeKey(seed, fieldId)` and writes to
  `resolveStore(input.world)` — the world's own `Map` when a world is supplied (`grid-tick.ts:742,
  759-760, 799`). The same key is used for lookup by `grid-tick.ts#gridEntryFor`
  (`grid-tick.ts:804-810`) and by `tools/registry/grid.ts#liveGridSummary` (`grid.ts:62`).
- `rollup-cache.ts#zoneKeyFor` builds the memo key from `[cache.scope, gridKey, zoneId, layer,
  stripKey, v${version}]`, where `gridKey = g${gridIdentityFor(field)}:${grid.fieldId}:${rows}x${cols}@${cellM}`
  (`rollup-cache.ts:125-145`). The **cache scope (world id)** is the first component, and a
  per-`FieldGrid` object identity is assigned via a `WeakMap` (`rollup-cache.ts:39, 111-117`).

## What works

- Within a world, `seed::fieldId` is the sole entry key, and each world has its own `Map`, so two
  worlds with the **same** seed and field each hold a distinct entry — their keys are identical
  *strings* but live in different maps. No cross-world key collision at the store layer.
- The rollup key explicitly includes `cache.scope`; equal `fieldId`/zone/layer/version across two
  worlds still produce different keys. This contradicts the prompt's suspected seam "cache key
  field/zone/layer/version only, with no world id" — the world id (scope) **is** present
  (`rollup-cache.ts:142`).

## What is broken or missing

- The `seed::fieldId` guarantee is undermined **one layer down** for zone commits: the pending
  raster-delta queue uses `${fieldId}::${zoneId}` only (no seed/world) and is process-global in
  production. See Stage 4 / F1. Key isolation for *allocation* is correct; key isolation for
  *pending writes* is not.

## How to fix

- Apply the F1 fix: key pending deltas by world identity (or include the seed) and drain only the
  owning world's map. Then `seed::fieldId` + world-scoped store + world-scoped queue form one
  consistent isolation boundary.

**Findings:** F1 (cross-cutting), F5.
