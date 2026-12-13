# Stage 08 - Harvest timing: right, too early, too late

**Verdict: Fully functional.** Harvest moisture, drydown, moisture-coupled loss, pod shatter and pod drop are live and published. The 35 C drying-air ceiling is a separate storage finding (DRY-01, stage 11).

## Claim under test

Harvest window Sep 20 - Oct 20, field moisture typically 16-22%, ideal market 15-16%, safe storage 15%, drying air below 35 C. Early means a drying bill, shrink, immature seed and low test weight; late means shatter/pod drop, frost, disease and mud. `estimateFieldHarvestMoisturePct`, `moistureCoupledHarvestLossPct`, `drydownMoisture` and `moistureDiscountCents` must be consumed at settlement and published, with a drydown forecast before booking the combine.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Harvest window | Present | `dry_bean.json` Sep 20 - Oct 20, `year_offset: 0`; outside-window is a non-blocking warning | source-verified |
| Moisture bands | Present | Grain handling dry_bean: 16-22 harvest, 15-16 ideal, 15 safe, 22 severe, 60 lb/bu | source-verified |
| Field moisture estimate | Live | `estimateFieldHarvestMoisturePct` -> `estimateFieldHarvestMoistureWithHumidityPct` -> harvest settlement and `harvestExplainView` | source-verified |
| Moisture-coupled loss | Live | `moistureCoupledHarvestLossPct` at whole-field and zoned settlement | source-verified |
| Drydown | Live in preview/status | `harvest.ts#drydownMoisture` via `moistureSettlementPreview`; `get_field_status.predictedHarvestMoisture` uses the catalog profile and generated weather | source-verified |
| Moisture discount | Live | `moistureDiscountCents` preview; `sell_spot` scale shrink + drying fee (canola/dry-bean grain lots are bu-typed for this branch only when the lot is bu - see DRY-01); dry-bean dock `dryBeanDockCentsPerLb` at settlement | source-verified |
| Pod shatter / drop | Live | `crop-quality.ts#dryBeanPodShatterLb` after Oct 20, subtracted from the harvested quantity | source-verified |
| Test weight | Live | `grainTestWeightBand('dry_bean')` = 60, stored on the lot and used for grade bands | source-verified |
| Drying air ceiling | Documented, unreachable | `DRY_BEAN_MAX_DRYING_AIR_TEMP_C = 35` is read only by `planDryerBatch` with crop options, which the lb-lot paths never reach (DRY-01) | source-verified |
| Frost | Live | Frost kill gate; harvest frost gate with explicit override | source-verified |
| Drydown forecast before labour | Live | `get_field_status.predictedHarvestMoisture` and harvest frost forecast | source-verified |

## Trace

- Whole-field: `harvest_field` -> `applyHarvestCompletion` -> `estimateHarvestMoisture`, `moistureCoupledHarvestLossPct`, `dryBeanPodShatterLb` -> `harvestToInventory`.
- Zoned: `settleZonedHarvest` -> the same shared helpers.
- Observation: `get_field_status.predictedHarvestMoisture`, `explain` limiters.
- Persisted: lot moisture/test weight/grade/value, wet-holding clock, storage quality.
