# Stage 3 — Zone means

## Question

Drive `qDayRollup`: are zone means weighted by worked area or acreage rather than a plain arithmetic mean of cells?

## Intended contract (docs)

`lat.md/spatial-internals.md#Cell nutrient and spray health` says `qDayRollup` aggregates cell quality into zone and field means. `lat.md/spatial-internals.md#Coverage masks` says `src/farmbench/engine/spatial/coverage.ts#workedFraction` "measures worked area for roll-ups". `lat.md/spatial-realism.md#Parallel determinism and caching` says the cached `fieldRollup` is an acres-weighted mean of zone means.

## What works

- `qDayRollup` (`src/farmbench/engine/spatial-nutrients-spray-health.ts:1147-1171`) computes a **field mean weighted by zone acres**: `weightedQualitySum += mean * zoneAcres; field = weightedQualitySum / totalZoneAcres` (lines 1164-1169). Empty zones default to `1` (neutral), and a zero-acre field defaults to `1`.
- `--seed 1` probe with two uneven zones:`cellsByZone = {Z-SMALL:[1,1,1,1], Z-LARGE:[0,0,0,0]}`, `zoneAcres = {Z-SMALL:10, Z-LARGE:90}` → `{"byZone":{"Z-SMALL":1,"Z-LARGE":0},"field":0.1}`. The large, low-quality zone dominates the field mean as intended; a plain arithmetic mean of the eight cells would be `0.5`.
- `fieldRollup` in the cached path (`src/farmbench/engine/spatial/layers.ts:215-230`) applies the same acres weighting, so caching does not change the field formula.

## What is broken or missing for an AI agent

- **Within each zone the mean is a plain arithmetic mean of cell q_day values** (`qDayRollup` lines 1158-1162: `cells.reduce(...) / cells.length`). The helper takes only `cellsByZone` and `zoneAcres`; there is no worked-area argument and no reference to `coverage.ts#workedFraction`. A zone where a sprayer worked only half the acres is scored as if all cells were worked equally. This contradicts the "worked area for roll-ups" contract in the coverage doc.
- The live input is the full strip cell list built in `src/farmbench/engine/spatial/grid-tick.ts:563-587`, not a worked mask, so the arithmetic bias would reach production if the rollup ran (see [02](02-cell-quality.md) and [08](08-evidence-and-settlement.md) for why it usually does not).
- `cachedFieldRollup` (`rollup-cache.ts:136-153`), the other acres-weighted reader, has no live caller, so the cached/documented path is also unused.

## Fix

1. Extend `qDayRollup`'s input with `workedByZone: Readonly<Record<string, readonly number[]>>` (per-cell worked fractions from `coverage.ts#workedFraction`) and compute each zone mean as `Σ(q_day × worked) / Σworked`, falling back to the arithmetic mean only when no coverage mask exists. Keep the field-level acres weighting unchanged.
2. Pass the per-cell worked mask from `grid-tick.ts#closeNightChunks` (the work-order coverage seam already produces cell masks) into `qDayRollup`.
3. Wire `cachedFieldRollup` into `get_grid_status` so the documented cached acres-weighted path has a live consumer.

## Evidence citations

`src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayRollup:1147-1171` (zone mean 1158-1162, field weighting 1164-1169); `src/farmbench/engine/spatial/coverage.ts#workedFraction`; `src/farmbench/engine/spatial/layers.ts#fieldRollup:215-230`; `src/farmbench/engine/spatial/parallel/rollup-cache.ts#cachedFieldRollup:136-153`; `src/farmbench/engine/spatial/grid-tick.ts:563-587`; `--seed 1` probe `QROLLUP uneven` and `QROLLUP plain-arithmetic-all-cells`.
