# 06 — Dirty signalling

## Question

Does a tick or zone commit bump only the owning world's cache version and clear
its entries?

## Design docs

- `lat.md/spatial-realism.md#Parallel determinism and caching` — "Caches carry
  a `world-N` scope and are tracked in a `WeakRef` registry; a version bump
  clears entries but never engine state"; `applyGridTickToState` bumps the
  world cache at tick end only when rasters actually changed;
  `notifyZoneCommits` bumps every live world-scoped cache on a zone commit.

## Source trace

- `markRollupDirty` (`rollup-cache.ts:88–103`) increments `version` and
  `bumps`, records `lastBumpReason`, copies the current generation into
  `staleEntries` and clears `entries`.
- Tick end (`grid-tick.ts:1868–1871`):
  `markRollupDirty(options.world?.rollupCache ?? globalRollupCache, ...)`.
  Called only when `rasterChanged` is true.
- Zone-commit hook (`rollup-cache.ts:260–265`): loops over all live caches and
  calls `markRollupDirty`; live caller is
  `src/farmbench/engine/scheduler/index.ts:1197`.

## Probe (seed 1)

1. Tick signalling with a world-scoped zone delta queued for A:
   - A's cache version moved `4 → 5`; B's version remained `4`.
   - A's entries were cleared; A's `staleEntries` kept the prior generation.
2. `notifyZoneCommits(1)` (the scheduler hook, unscoped):
   - both A and B cache `bumps` increased by one, and `lastBumpReason` became
     `zone-commits:1`.

## What works

- Tick-driven invalidation is scoped to the owning world and only fires on real
  raster changes; this is the main correctness requirement and it passes.
- Bumping a version only affects memo entries; rasters, canonical state and
  `gridLiveChecksum` are unchanged by invalidation itself.
- A clean tick (no dirty chunks or deltas) does not bump, matching the doc.

## What is broken or missing

- **F-04 (Low):** zone-commit invalidation is not world-scoped. It bumps every
  live session cache plus `globalRollupCache`, violating the "only the owning
  world" reading of this stage (memo-only: no math leak, but cross-session
  churn and misleading per-session bump counters).

## Fix

- Add `world?: GridWorld` to `notifyZoneCommits`, invalidate only
  `world.rollupCache` when provided, and pass the scheduler's session world
  through the zone-completion call. Retain the broadcast only for legacy callers
  with no world.
