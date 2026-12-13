# Stage 08 - Harvest timing: right, too early, too late

**Verdict: Fully functional.** The moisture-coupled loss, field drydown, 7-day moisture prediction, grade and exposure losses are all live on the harvest settlement path and readable before booking. The 15% severe-moisture sale gate is a separate settlement gate audited in stage 12 (SUF-01).

## Claim under test

Harvest window Oct 1 - Nov 10, field moisture typically 15-25%, ideal/safe storage 8-10%, 28-32 lb/bu basis and a 15% severe gate. Too early means high moisture, a drying bill, shrink, immature seed and low test weight; too late means head rot, shatter, bird damage, sprout damage and frost. `estimateFieldHarvestMoisturePct`, `moistureCoupledHarvestLossPct`, `drydownMoisture`, `moistureDiscountCents`, `shatterLossFactor` and `lodgingLossFactor` must be consumed at settlement and published in `get_field_status`, and the 2,200 lb/ac yield must be converted consistently with 28-32 lb/bu.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Harvest window | Present | `sunflower.json` harvest date_range Oct 1 - Nov 10, `year_offset: 0`; `crop-zones.ts#isZoneHarvestReady` and the whole-field maturity gate enforce stage, not the catalog window (outside-window is a non-blocking warning) | source-verified |
| Typical / ideal / severe moisture | Present | `catalog/data/grain-handling.json` sunflower: typical 15-25, ideal 8-10, `elevator_drying_gate_pct 10`, `elevator_severe_moisture_pct 15`, test weight 28-32 | source-verified |
| Field moisture estimate | Live | `harvest-moisture.ts#estimateFieldHarvestMoisturePct` -> `#estimateFieldHarvestMoistureWithHumidityPct` (weather-integrated) -> `crop-completion.ts#estimateHarvestMoisture` at settlement and `observe-views.ts#harvestExplainView` for observation | source-verified |
| Moisture-coupled loss | Live | `harvest-moisture.ts#moistureCoupledHarvestLossPct` (wet 0.4/pt above safe, dry 0.5/pt below shatter, 0.3/day delay) at `crop-completion-harvest.ts:580` and `crop-zone-commit.ts:608` | source-verified |
| Drydown | Live in preview, profile-driven in status | `harvest.ts#drydownMoisture` is consumed by `moistureSettlementPreview`; `get_field_status.predictedHarvestMoisture` uses the catalog drydown/rewet profile through `w3-read-tools.ts#predictedHarvestMoistureFor` | source-verified |
| Moisture discount | Live at elevator; not at lb spot | `harvest.ts#moistureDiscountCents` in the settlement preview; elevator drying/shrink path (`settle_elevator`); spot lb sale carries grade `high moisture` (12% haircut) but no per-point moisture dock (SUF-01) | source-verified |
| Shatter loss | Live | `timing-curves.ts#shatterLossFactor` at `crop-completion-harvest.ts:602`; published as a yield limiter by `harvestExplainView` | source-verified |
| Lodging loss | Advisory name, live path elsewhere | `timing-curves.ts#lodgingLossFactor` is labelled advisory by `ADVISORY_LOSS_FACTOR_LABELS` and has no settlement caller; lodged loss is priced through `yield.ts#lodgingStressFactor` from `lodgingPercentFromWeather` at harvest | source-verified |
| Test weight used | Live for grade and capacity | `crop-quality.ts#grainTestWeightBand` (oilseed band 28-32) feeds `harvestGrade`, stored on the lot, and `oilseedLbPerBushel` converts lb<->bu for storage capacity, Night shrink and haul math. The moisture model itself is percentage-based and does not need test weight | source-verified |
| Units consistent | Present | Stand `yieldUnit` is `lb`, the lot unit is `lb`, price is c/lb; no 56/60 lb/bu grain basis is mixed into the sunflower lot. `crop-completion.ts#harvestedKgHa` converts lb -> kg for residue/export consistently | source-verified |

## Trace

- Whole-field: `harvest_field` -> `applyHarvestCompletion` -> `harvestQualityOverlay`, `harvestDelayDays`, `estimateHarvestMoisture`, `moistureCoupledHarvestLossPct`, `shatterLossFactor`, bird-damage exposure -> `harvestToInventory`.
- Zoned: `applyZoneDECommit` -> `settleZonedHarvest` -> the same shared helpers.
- Observation: `get_field_status.predictedHarvestMoisture` (7-day, catalog profile + generated weather), `explain` block (`yieldLimiters`, `qualitySplit`, `pollinationPct`) via `observe-views.ts#harvestExplainView` mirroring the settlement helpers.
- Persisted: lot `moisturePct`, `testWeight`, `grade`, `valueCents`, `wetHoldingHours/Limit`, `storageQuality`; bounded and validated by the storage/inventory invariants.

## Notes

- The prompt's phrasing that the test weight is "used in the moisture model" does not match the implementation: the moisture model is a percentage drydown/rewet model. Test weight is used where a lb<->bu conversion is genuinely required (grade bands, bin capacity, Night shrink, elevator math). This is a documentation mismatch, not a crop defect.
- `lodgingLossFactor` is explicitly an advisory calculator with no settlement caller; the live lodged-stand loss path is `lodgingStressFactor`. Recorded here as documented, not as a new finding.
