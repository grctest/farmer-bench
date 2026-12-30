# 07 Spatial health

## Scope

Does the committed zone change spatial health as documented, once only?

## What the docs say

`lat.md/engine-support.md#Zone commits and spatial health` links
`applyZoneCompletion` and `applyZoneDECommit` to the spatial kernels, and
states that `applyGridTickToState` advances the live grid while "zone commits
bump the memo cache". `N_BURN_RATIO_TRIGGER`, `qDayRollup`,
`coverageCappedRate`, `safetyIncidentRate` and `roadClosureDecision` are named
as the spatial/health readers.

## Implementation reality

- C-owned commits (`till`, `mulch`, `roll`, `weed`, `stone_pick`,
  `bale_straw`) in `applyZoneCompletion` mutate only field-level scalars
  (`residueKgHa`, `weedSeedbank`, `phosphorusStratification`, `soil.ph`,
  `lime`, `stoneLoad`). They do **not** write `field.zones`,
  `zoneSoils`, `sprayDamage`, `pestLevel` or grid cells.
- `runScheduler` calls `notifyZoneCommits(committedZones)`, which only marks
  the in-memory roll-up caches dirty (`spatial/parallel/rollup-cache.ts`). It
  changes timing, never state or hashes.
- The spatial grid is advanced once per phase by
  `spatial/grid-tick.ts#applyGridTickToState` (called from
  `engine/agronomy.ts`), not by C-owned zone commits.
- D/E zone commits (`applyZoneDECommit`) *do* write zone truth and feed the
  grid: `writeZonePlots` → `queueZoneRasterDeltas` → `queueZoneCommitDelta`,
  drained by `applyGridTickToState` on the next tick (once per committed zone,
  guarded by the commit bit).

## Probe evidence

`probes/probe-zone-commit-live.seed1.ts` shows the C-owned commit changing
field state only (`weedSeedbank`, `phosphorusStratification`); the persisted
zone rows and their `sprayDamage`/`pestLevel` fields were not touched by the
commit. The documented `notifyZoneCommits` hook is live and memo-only
(`source-verified`).

## Result

**As documented for the C-owned path — but the docs' heading overclaims.**
"Zone commits and spatial health" is really: C-owned commits change
field-level chemistry and bump a memo cache; D/E commits queue per-zone raster
deltas for the next grid tick. If per-zone spatial health is expected to
change directly on a C-owned commit, that seam does not exist. Recorded as
informational finding F4.
