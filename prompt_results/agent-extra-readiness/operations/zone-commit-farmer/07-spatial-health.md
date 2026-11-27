# 07 — Spatial health

## Question
Does the committed zone change spatial health as documented, once only?

## Documented intent
Docs: `lat.md/engine-support.md#Zone commits and spatial health` says zone commits bump a memo cache while `applyGridTickToState` advances the grid; spatial kernels scope scalar thresholds per cell/zone.

## Source-verified trace
`scheduler/index.ts`:1008-1012 calls `notifyZoneCommits(committedZones)` from `engine/spatial/parallel/rollup-cache.ts` (imported at `index.ts`:62) — a **memo-only** cache invalidation, no health state write. Field scalars (residue/weed seedbank/P stratification) are written by `applyProportionalFieldEffect`, which spatial readers later consume. `buildObservation` search found no committed-zone spatial-health field.

## Runtime probe
Not probed (no realism session constructed).

## Verdict
**GAP (Medium):** the spatial-health consequence of a zone commit is indirect (field scalars) plus a memo bump; the agent cannot observe a `spatial health changed once` delta through any public read.

## Finding and fix
Expose a per-zone committed/spatial-health delta in the status or observation view, or document that spatial health is derived and memo-only.

**Fix:** Medium
