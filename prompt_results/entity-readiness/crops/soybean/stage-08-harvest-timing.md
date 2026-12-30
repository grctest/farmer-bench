# Stage 8 — Harvest timing: right, too early, too late

**Outcome:** partially functional (source-verified) — **SB-02 (Medium)**:
window not enforced; **SB-03 (Medium)**: standing shatter accrued but not
settled; **SB-04 (Low)**: no soybean field sprout model.

## Evidence matrix

| Check | Evidence class | Source symbol / path | Status |
|---|---|---|---|
| Harvest window Sep 25–Nov 15; field 13–18%, ideal 13%, safe 11–13%, 60 lb/bu, severe 18%, 3 ¢/pt shrink | source-verified | `crops/soybean.json`; `catalog/data/grain-handling.json` soybean profile | pass |
| Harvest window enforced by a gate | source-verified | `tools/harvest-gates.ts#harvestWindowBlock` (crop filter excludes soybean) | SB-02 (fail) |
| Calibrated field moisture and EMC consumed | source-verified | `engine/harvest-moisture.ts#estimateCalibratedHarvestMoisturePct`, `#estimateFieldHarvestMoisturePct`; `engine/crop-completion.ts#estimateHarvestMoisture` | pass |
| Moisture-coupled loss (`0.4`/point wet, `0.3`/day delay) | source-verified | `engine/harvest-moisture.ts#moistureCoupledHarvestLossPct`; zoned harvest call | pass (zoned only) |
| Soybean 0.5 bu/ac per point below 11% moisture shatter consumed | source-verified | `engine/calibrated-weather.ts#soybeanShatterBushelsPerAcre`; `engine/crop-completion-harvest.ts#harvestShatterFactor`; zoned `settleZonedHarvest` | pass |
| Standing shatter after maturity consumed at harvest | source-verified | `engine/timing-curves.ts#standingShatterPct`; `engine/phenology.ts` writes `stand.shatterPct`; `observe-alerts.ts` alerts | SB-03 (fail) |
| Drydown forecast visible before booking | source-verified | `get_field_status.predictedHarvestMoisture`; `w3-read-tools.ts#predictedHarvestMoistureFor` | pass |
| `moistureDiscountCents` consumed at settlement | source-verified | `engine/harvest.ts#moistureDiscountCents` (preview); live elevator dockage in `elevator.ts#elevatorMoisture*` and `elevatorBuyerTerms`; `get_crop_guide` labells it preview-only | pass (preview vs cash distinction documented) |
| `lodgingLossFactor` | source-verified | `engine/timing-curves.ts#lodgingLossFactor` (advisory only, documented); live `yield.ts#lodgingStressFactor` | advisory, not re-filed |
| Late-harvest sprout damage | source-verified | `crop-completion-harvest.ts` (`winter_wheat` only) | SB-04 |
| Field made untrafficable by mud blocks harvest | source-verified | `tools/harvest-gates.ts#harvestGateOutcome`; `engine/soil.ts#isTrafficable` | pass |

## End-to-end trace

- **Tools**: `get_field_status` (seven-day predicted moisture), `harvest_field`,
  `schedule_delivery`/`haul_load`.
- **Gate**: `harvestGateOutcome` enforces trafficability and frost; the dated
  window gate is neutral for soybean due to `harvestWindowBlock`'s crop filter.
- **Engine**: `applyHarvestCompletion` / `settleZonedHarvest` call
  `estimateHarvestMoisture`, `harvestShatterFactor` and
  `moistureCoupledHarvestLossPct`, then mint the lot.
- **Mutation**: moisture, grade, test weight, `shatterPct` (persisted on the
  stand, not consumed), wet-holding clock, nutrient export and legume credit.
- **Observation**: `harvestExplainView` publishes settled moisture, test
  weight, harvest-loss share and yield limiters.
- **Settlement**: the harvest value/lot uses the computed yield and grade; the
  sale outlet then applies the wet-lot shrink/drying math.

## Notes

- Two harvest shapes diverge: zoned harvest subtracts a generic 0.5 bu/ac/day
  `delaySpoilageBuPerDay` and applies `moistureCoupledHarvestLossPct`; the
  whole-field harvest does not, and both ignore `stand.shatterPct`.
- The catalog's "0.5 bu/ac" rule is 0.5 bu/ac per moisture point below 11%,
  enforced only on the moisture curve.
- The prompt's `sprout damage from a wet cool autumn` is not modeled for
  soybean (winter wheat only).

