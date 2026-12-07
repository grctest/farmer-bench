# Stage 06 - Planting calendar (canola)

**Stage question:** Are the Mar 15 - Apr 15 window, the Apr 1-15 optimum, the day-140 final planting, the planting-date yield factor, the soil-temperature gate and final-planting coverage live, is the early window reachable, and can a replant produce a new stand?

**Evidence base:** source-only (no runtime probe).

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass (early window inside the opening phase locks) | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass (crust alert + replant trigger) | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Pass (replant path exists) | source-verified |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| Catalog window Mar 15 - Apr 15, optimum Apr 1-15 | `src/farmbench/catalog/data/crops/canola.json:11-31` | source-verified | present |
| Planting slope optimalDay 98, 5 C min soil temp | `src/farmbench/engine/timing-curves.ts:85-90` | source-verified | present |
| `plantingDateYieldFactor` / `calibratedPlantingYieldFactor` | `src/farmbench/engine/timing-curves.ts:173`, `:433` | source-verified | live |
| `soilTemperatureGate` | `src/farmbench/engine/timing-curves.ts:212` | source-verified | live |
| Final planting day 140 | `src/farmbench/engine/timing-curves.ts:962`; RMA `src/farmbench/engine/calibrated-finance.ts:207` | source-verified | consistent |
| `finalPlantingCoverage` / `FINAL_PLANTING_VOID_FACTOR` 0.7 | `src/farmbench/engine/timing-curves.ts:1019-1032`; `crop-completion.ts:838-843` | source-verified | live |
| Replant trigger for canola (270k threshold, 393,250 target, day 115) | `src/farmbench/engine/timing-curves.ts:558-562` | source-verified | present |
| Crust alert deadline from the day-140 calendar | `src/farmbench/engine/observe-alerts.ts:215-221`, `:1367-1395` | source-verified | live |
| Replant work order rebinds seed/labour/machine | `src/farmbench/engine/crop-zones.ts:1606-1612`; `src/farmbench/tools/registry/scheduler.ts` replant order | source-verified | path exists |

## End-to-end trace

`plant_field` -> `plantingDateYieldFactor` x `soilTemperatureGate` (5 C) -> `finalPlantingCoverage` (vs day 140) -> late plant voids coverage x0.7 -> crusting -> `crustingEmergenceLossFraction` -> replant check -> `replantTriggered` -> replant work order.

## Source-verified specifics

- The slope midpoint (day 98 = Apr 8) is inside the published Apr 1-15 optimum, matching the catalog.
- Canola's crust alert is a real, crop-specific notice with a deadline derived from the same final-planting day used by insurance.
- `REPLANT_TRIGGERS.canola` is derived from 5.5 lb/ac x 110,000 seeds/lb x 0.65 = 393,250 target, consistent with `seedPopulationForCrop`.

## Gaps

- The replant path is exercised through the zoned stand machinery; its settlement inherits the zoned harvest findings (CAN-01/CAN-02) when the replanted crop is later harvested.
