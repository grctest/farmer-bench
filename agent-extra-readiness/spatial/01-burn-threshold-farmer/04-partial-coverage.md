# Stage 4 — Partial coverage

## Question

Verify `workedFraction` is used so an unworked cell contributes zero burn rather than lowering the mean burn of worked cells.

## Intended contract (docs)

`lat.md/spatial-internals.md#Coverage masks` (line 41) says `workedFraction` "measures worked area for roll-ups". `lat.md/spatial-realism.md#Grid truth` (lines 15–17) says dirty chunks advance rasters. `src/farmbench/engine/spatial/coverage.ts:91` comments "Fraction of field cells worked (headland = 1 - worked where unworked)". The module header of `spatial-nutrients-spray-health.ts:10-13` promises zone/cell overloads "never mean-dilute partial coverage across the whole field".

## What works

- `workedFraction` is live code with a live caller: `src/farmbench/engine/spatial/coverage.ts#workedFraction:92-99` is called from `src/farmbench/engine/scheduler/work-orders.ts:876`.
- Work-order progress uses acres-exact math (`doneAcres`) and rasterizes a true cell mask (`rasterizeOrderCoverage`), so the *progress* bookkeeping does not dilute a partial pass.
- Work-order application targets whole zones (`crop-zone-commit.ts:357,386`: `targetZoneIds: [zoneId]`), so a half-field is naturally represented as "fertilize one of two zones" — clean zones keep their soil (`applyFertilizerToZones:518-528`).

## What is broken or missing for an AI agent

- **`workedFraction` is computed and discarded.** `work-orders.ts:876-877`: `const impliedAcres = workedFraction(mask) * order.acres; void impliedAcres;`. Nothing gates burn, quality or progress on it; the docs' "measures worked area for roll-ups" is not true on any live path.
- **`qDayRollup` has no coverage awareness.** `spatial-nutrients-spray-health.ts#qDayRollup:1147-1171` takes `cellsByZone` and a `zoneAcres` map and computes a plain arithmetic mean of cell `q_day` values. Probe `[evidence/probe-thresholds.json](evidence/probe-thresholds.json)`: cells `[0.3, 1]` (one burned at the N floor, one clean) → zone mean **0.65**, versus worked-only mean **0.30** — a **0.35 dilution**. A half-zone pass inside a single zone is therefore mean-diluted exactly the way the docs say cannot happen.
- **Grid zone strips are never split by coverage.** `grid-tick.ts#zoneStripsForField:245` assigns whole row bands to zones; the worked mask from `coverage.ts` never reaches `qDayRollup`'s `cellsByZone` (built at `grid-tick.ts:643-651` from all strip cells). The coverage seam and the quality rollup are disconnected.
- The raster cell count is also wrong for this field (stage 5/3 evidence: 1618 estimated vs 1620 allocated), compounding any mask/rollup alignment.

## Fix

1. Make `workedFraction` authoritative or remove the fiction: replace `void impliedAcres` at `work-orders.ts:877` with an assertion against `doneAcres`, and pass the worked mask into the grid tick.
2. Extend `qDayRollup` with an optional `workedMask` per zone; compute each zone mean only over worked cells (unworked cells contribute neutral 1.0 to the field acreage weight, not to the burn mean).
3. Wire the rasterized coverage mask from `work-orders.ts` into `applyGridTickToState` so `cellsByZone` reflects the actual worked cells; update `lat.md/spatial-internals.md#Coverage masks` to say what the function now does.

## Evidence citations

`src/farmbench/engine/spatial/coverage.ts#workedFraction:92-99`, `#rasterizePasses:30-64`; `src/farmbench/engine/scheduler/work-orders.ts:864-882`; `src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayRollup:1147-1171`; `src/farmbench/engine/spatial/grid-tick.ts#zoneStripsForField:245`, `#closeNightChunks:643-652`; `--seed 1` probe field `qDayRollupHalfField`.
