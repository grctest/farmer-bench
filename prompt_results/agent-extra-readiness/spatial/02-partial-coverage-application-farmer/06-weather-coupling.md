# Stage 6 — Weather coupling

Question: do field weather and downwind drift shift which cells receive the local spray, and does a hail day change the observed outcome?

## What works

- **source-verified** the grid tick computes a per-cell `cellDelta` from seeded cell weather (wind, convective cells, swath, hail) and uses `driftExposure01` to reduce spray retention:
  `driftRetention: 1 - delta.driftExposure01` (`grid-tick.ts:1088-1093`).
- **source-verified** hail reduces physical quality per cell via `1 - 0.5*hailSwath01` (`:1098-1100`) and marks chunks dirty.
- **source-verified** the scalar spray path derives drift/setup efficacy from the weather context (`crop-operations.ts` spray efficacy chain, documented in the threshold table's deposit row).

## Gaps

- The zone-commit deposit helpers do not take weather at all: `applyFertilizerToZones`/`applyManureToZones` have no wind or drift input, so weather coupling exists only in the grid kernel and the scalar spray path, not in the zone D/E commit.
- `spreadPestZoneToZone` ignores real wind (hard-coded 0.5 alignment, stage 5).

## Fix

- Thread the per-cell wind/drift into the zone deposit path, or route zoned deposits through the grid kernel so one weather authority applies.

## Evidence

source-verified.
