# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year produce observable evidence that the rollup guarantee holds, or is the mechanic cosmetic?

## What works

- **source-verified** the rollup is recomputed at every Night close from live rasters and persisted into the grid receipt (`qDayByZone`, `fieldQDay`), and zone quality is persisted onto the field via the grid quality seam read by scoring.
- **committed-artifact** `tests/unit/engine/field-zones.test.ts:50-90` covers acreage-weighted `rollupZoneScalars`, and `p1-spatial-realism.test.ts:277-297` covers `qDayForCell` against `closeDayCell`.
- **source-verified** the rollup cache is memo-only, keyed by world scope/field/zone/layer/dirty version (`rollup-cache.ts`), so it cannot change weighting.

## Gaps

- **Zone geometry disagree** (rows in the grid world vs columns in coverage) means the qDay zone mean and the zone progress used for commits are over different cell sets.
- No committed test drives a tool-created zoned order and checks the final NAV sensitivity.

## Fix

- Unify zone geometry, then add a fixed-seed end-to-end rollup test (zone quality -> field quality -> NAV).
