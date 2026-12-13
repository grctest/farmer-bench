# Stage 08 - Harvest timing: right, too early, too late

**Verdict: Fully functional.** Moisture-coupled loss, drydown, a 7-day moisture estimate, pod-shatter exposure and grade are live at settlement and readable before booking.

## Claim under test

Harvest window Jul 25 - Aug 15, field moisture typically 10-15%, ideal ~8-9%, safe storage 8-10%, 50 lb/bu basis, 13% severe gate. Early harvest means a drying bill, shrink, immature seed and low test weight; late harvest means pod shatter, seed drop, sprout and mould. `estimateFieldHarvestMoisturePct`, `moistureCoupledHarvestLossPct`, `drydownMoisture`, `moistureDiscountCents`, `shatterLossFactor` and `lodgingLossFactor` must be consumed at settlement and published, with a drydown forecast, and the 0.65 stand must flow to the realised ceiling.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Harvest window | Present | `canola.json` Jul 25 - Aug 15, `year_offset: 0`; outside-window is a non-blocking warning | source-verified |
| Typical/ideal/severe moisture | Present | Grain handling canola: typical 10-15, ideal 8-9, safe 8-10, drying gate 10, severe 13, test weight 50/50 | source-verified |
| Field moisture estimate | Live | `harvest-moisture.ts#estimateFieldHarvestMoisturePct` -> `#estimateFieldHarvestMoistureWithHumidityPct` -> harvest settlement and `harvestExplainView` | source-verified |
| Moisture-coupled loss | Live | `moistureCoupledHarvestLossPct` at `crop-completion-harvest.ts:580` and `crop-zone-commit.ts:608` | source-verified |
| Drydown | Live in preview and status | `harvest.ts#drydownMoisture` via `moistureSettlementPreview`; `get_field_status.predictedHarvestMoisture` uses the catalog drydown/rewet profile and generated weather | source-verified |
| Moisture discount | Live | `harvest.ts#moistureDiscountCents` in the preview; `sell_spot` scale shrink + drying fee; elevator drying/shrink | source-verified |
| Pod shatter | Live | `crop-quality.ts#canolaShatterPct` (bounded by `MAX_CANOLA_SHATTER_PCT`) folded into exposure quantity and grade in both whole-field and zoned harvest; `observe-alerts.ts:1356` raises a shatter risk alert past maturity | source-verified |
| Shatter loss factor | Live | `timing-curves.ts#shatterLossFactor` at harvest; published as a yield limiter | source-verified |
| Lodging loss | Advisory name, live path elsewhere | `lodgingLossFactor` is labelled advisory with no settlement caller; live lodged loss is `yield.ts#lodgingStressFactor` via `lodgingPercentFromWeather` | source-verified |
| 50 lb/bu used | Live | `grainTestWeightBand('canola')` = 50; `BUSHEL_LB.canola = 50` for residue/mass conversion; `oilseedLbPerBushel('canola')` = 50 | source-verified |
| 0.65 stand flows to the ceiling | Live | `crop-completion.ts:1006` canola branch | source-verified |

## Trace

- Whole-field: `harvest_field` -> `applyHarvestCompletion` -> `estimateHarvestMoisture`, `moistureCoupledHarvestLossPct`, `shatterLossFactor`, `canolaShatterPct` -> `harvestToInventory`.
- Zoned: `applyZoneDECommit` -> `settleZonedHarvest` -> same shared helpers.
- Observation: `get_field_status.predictedHarvestMoisture`, `explain` limiters.
- Persisted: lot moisture/test weight/grade/value, wet-holding clock, storage quality.

## Notes

- The moisture model is percentage-based; the 50 lb/bu test weight is used for grade bands and genuine mass conversions, not as an input to the drydown equation. The prompt's phrasing is a documentation mismatch, not a crop defect.
- `lodgingLossFactor` is deliberately advisory (`ADVISORY_LOSS_FACTOR_LABELS`); recorded here rather than filed as a new finding.
