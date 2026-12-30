# Stage 06 — Planting calendar: right, too early, too late

**Verdict: Functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | What was verified | Source symbol | Evidence |
|---|---|---|---|
| Exposed | Catalog window Mar 25–May 5, optimum Apr 5–Apr 25; `PLANTING_SLOPES.potato` optimalDay 105 (Apr 15), early slope 0.003/day, late slope 0.008/day, minSoilTempC 7.2; `CALIBRATED_PLANTING_WINDOWS.potato` optimal 95–115 with 0.008/day late from day 141 | `src/farmbench/catalog/data/crops/potato.json`; `src/farmbench/engine/timing-curves.ts:100,365` | source-verified |
| Reachable | Planting completion prices (Jan-day converted) `calibratedPlantingYieldFactor`, `finalPlantingCoverage` (day 140), `FINAL_PLANTING_VOID_FACTOR = 0.7` (unless `finalPlantingOverride`); the booking emits `outsideCatalogWindowWarning`, `cold_seedbed`, `past_final_planting`, `stone_load`, `no_contract` warnings | `src/farmbench/engine/crop-completion.ts:845-875`; `src/farmbench/engine/timing-curves.ts#FINAL_PLANTING_DAYS:967`, `#finalPlantingCoverage:1020`, `#FINAL_PLANTING_VOID_FACTOR:1033` | source-verified |
| Reachable | 7.2 °C seedbed gate: `plantingSeedbedAssessment` uses `timingSlope.minSoilTempC` (7.2) to warn `cold_seedbed` and refuse with `COLD_SEEDBED_ZERO_YIELD` when predicted seed quality ≤ 0; `germinationFactor` prices cold soil into stand quality. `soilTemperatureGate`/`calibratedPlantingSoilTempGate` are consumed in the zoned fan-out path (and canola alert) rather than the whole-field walk | `src/farmbench/tools/registry-work-order-planting.ts:215-230,1497-1520`; `src/farmbench/engine/crop-zones.ts:381-383`; `src/farmbench/engine/timing-curves.ts#soilTemperatureGate:214`, `#calibratedPlantingSoilTempGate:422` | source-verified |
| Executed | Planting work order binds seed quantity, seed unit, population factor, variety, seed lot, calibration and (via scheduler) a crop-scoped machine; completion creates `createCropStand` with `plantingDay` (run day) and `predictedFloweringDay` | `src/farmbench/engine/crop-completion.ts:1071,1129`; `src/farmbench/engine/phenology.ts#createCropStand:446` | source-verified |
| Effective | Too-early cold soil: cold-seedbed warning + germination penalty in stand quality; crusting after planting cuts the stand and surfaces `replantRecommended`. Too-late: yield slope, day-140 void (`0.7` multiplier), lost GDD, and the same frost/blight exposure | `src/farmbench/engine/crop-completion.ts:845-875`; `src/farmbench/engine/crop-completion.ts:1022`; `src/farmbench/engine/crop-zones.ts:2023` | source-verified |
| Observable | Replant: when the stand fails/is recommended, `plant_field` returns `REPLANT_REQUIRED` with `replantEconomics` (net benefit, recommendation) instead of silently planting; a subsequent `replant:true` plant order rebinds seed pieces, labour and planter (new order; seed consumed at completion) | `src/farmbench/tools/registry-work-order-planting.ts:880-930`; `src/farmbench/engine/timing-curves.ts#replantEconomics:891` | source-verified |
| Effective | Prevented-planting/insurance: prevented-planting encumbrance blocks harvest of the same crop-year and `FINAL_PLANTING_DAYS` is shared with the insurance engine (single canonical deadline) | `src/farmbench/tools/registry-work-order-harvest.ts:220-235`; `src/farmbench/engine/timing-curves.ts#FINAL_PLANTING_DAYS:982` | source-verified |

## Trace notes

- The January-based calendar constants (optimal day 95–115, final planting day 140) are correctly converted with `janDayOfYearFromRunDay` before comparison — the run clock is March-based.
- Borderline note: `soilTemperatureGate`/`calibratedPlantingSoilTempGate` are the prompt-named helpers, but the whole-field planting settlement uses `PLANTING_SLOPES.minSoilTempC` + `germinationFactor` + `plantingSeedbedAssessment`. The 7.2 °C gate is therefore live and consistent; the helpers are only wired in the zone path (F-08, Low).
- The replant path re-uses the same plant work order machinery and therefore re-binds a planter and operator through the scheduler; it does not mutate a failed stand in place.

## Relevant findings

- F-08 (Low): whole-field potato planting reads the 7.2 °C gate via `PLANTING_SLOPES`/`germinationFactor`, not via the prompt-named `soilTemperatureGate`/`calibratedPlantingSoilTempGate` (those are only called by the zoned path).
