# 07 — Disposal

## Question

Drop one world and confirm the other still ticks without stale or shared state.

## Design docs

- `lat.md/spatial-realism.md#Grid truth` — world is owned by the run; "worlds
  are disposed by dropping the reference" (`grid-tick.ts#GridWorld` comment).
- `lat.md/spatial-realism.md#Parallel determinism and caching` — live caches
  are tracked in a `WeakRef` registry, so a dropped world's cache is collected.

## Source trace

- `liveCaches` is `WeakRef<RollupCache>[]` (`rollup-cache.ts:42`), populated by
  `createRollupCache` (`rollup-cache.ts:61`) and pruned in `liveRollupCaches`
  (`rollup-cache.ts:67–76`).
- `createSession` holds the only strong reference to a session's `gridWorld`
  (`dispatcher.ts:443`); dropping the session releases it.
- `resetGridTickStore(world?)` (`grid-tick.ts:379–390`) clears the store and
  pending delta maps when explicitly called (tests), but is not part of normal
  session disposal.

## Probe (seed 1, `/tmp/probe-disposal.ts`)

A doomed session was created, ticked once, then dropped out of scope and
`Bun.gc(true)` was run. The surviving sessions A and B kept ticking:

```text
doomedScope: world-4
doomedScopeCollected: true
scopesAfterDispose: ["world-3", "world-2", "world-1"]
survivorAAdvanced: true
survivorAChangedOnlyItsOwnWorld: true
survivorBChecksumBefore: b657016d
survivorBChecksumAfterATick: b657016d
survivorBChecksumAfterOwnTick: 162aaada
survivorBAdvanced: true
```

The dropped cache disappeared from the registry, and A's next tick (including
an A-scoped zone delta) did not alter B's checksum until B ticked its own
phase.

## What works

- Worlds are released by dropping references; no shared mutable grid state
  survives the drop.
- Survivors tick independently, and a scoped delta in A cannot reach B.

## What is broken or missing

- Normal disposal is correct. Note the test/operator helper
  `resetGridTickStore(world)` clears the shared `pendingZoneCommitDeltas` and
  `pendingZoneCommitDeltasBySeed` maps globally even when given one world
  (`grid-tick.ts:380–383`), which could discard another world's pending deltas;
  this is unrelated to session disposal but is a residual cross-world side
  effect in the same seam.
- Because F-01's global pending delta map can outlive a dropped world, an
  unscoped delta queued before disposal could still be drained by a survivor
  for the same `fieldId`.

## Fix

- Fix F-01 so pending deltas are always world-scoped; then disposal cannot
  leave a cross-world delta behind.
- In `resetGridTickStore(world)`, clear only the passed world's map when a
  world is supplied; leave the unscoped/seed maps for unscoped resets.
