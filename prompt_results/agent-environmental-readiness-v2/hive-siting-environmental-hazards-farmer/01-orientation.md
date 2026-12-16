# Stage 1 — Orientation

Question: can the agent see candidate site scores, nearby hazards and sensitive neighbours
before committing hives?

## What is exposed

- **source-verified** `src/farmbench/tools/registry/foundation.ts` → `get_apiary_quality`
  returns per-colony `placement`, `sitingHazardFactor`, `driftExposureFactor`
  (`driftExposureForPlacement(entry.placement, nearestTargetDistanceKm)`), `geographyBasis`,
  `waterL`, `waterStressed`, `forageIndex`, `miteLevel`, `splitReady`/`splitBlockers` and
  `winterRisk`. The projection is `apiaryObservationProjection`
  (`src/farmbench/engine/apiary-quality.ts:1147`) plus `apiaryObservationProjection` helpers.
- **source-verified** `src/farmbench/tools/registry/quotes.ts:1164` registers
  `assessHiveSitingTool`, a read-only quote endpoint that calls `assessHiveSiting(siteKind,
  { neighbourDistanceKm })` and echoes `nearestSensitiveNeighbour`.
- **source-verified** `src/farmbench/engine/community.ts#nearestSensitiveNeighbour` selects the
  closest neighbour inside the drift radius that is a beekeeper, water body, sensitive-crop
  holder or town, sorted by distance then id.
- **source-verified** `src/farmbench/engine/bees.ts#createApiarySystem` recomputes siting each
  tick from `seamByColony.get(...)?.siteKind`, so the status readout and the settlement path use
  the same seam.

## What is weak for an agent

- The hazard readout is only meaningful once `apiarySeams[].siteKind` exists. On a fresh
  apiary that seam is absent, so `sitingHazardFactor` is `null` and the agent cannot preview a
  hazard from `manage_bees place` alone; it must call the separate population/quote tool.
- `nearestTargetDistanceKm` is a single nearest target; there is no per-neighbour hazard map,
  only one scalar distance from `nearestSensitiveNeighbour`.

## Fix

None required for orientation; the exposure gap belongs to [placement](04-placement-relocation.md).
