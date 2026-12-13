# Stage 08 - Harvest timing: right, too early, too late (`oats`)

- **Verdict:** Partially functional
- **Evidence class:** source-verified; runtime **not re-probed**.
- **Prompt contract:** harvest Jul 5-25; field moisture typically 14-18%, ideal 12.5-13%, safe 12-13%, 32 lb/bu, 16% severe gate; early = drying bill/shrink/immature/low test weight; late = shatter/lodging, sprout, mould from wet harvest; `estimateFieldHarvestMoisturePct`, `moistureCoupledHarvestLossPct`, `drydownMoisture`, `moistureDiscountCents`, `shatterLossFactor`, `lodgingLossFactor` consumed and published; drydown forecast visible; 32 lb/bu used in moisture model and bushel accounting.

## Claimed behaviour

Oats moisture should be estimated and priced, the 32 lb/bu basis should govern bushel math, and a late wet harvest should be dangerous.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Harvest window | Pass (advisory) | `oats.json` Jul 5-25; not enforced (OA-04) |
| Moisture bands | Pass | `grain-handling.json` oats typical 14-18, ideal 12.5-13, safe 12-13, severe 16, 32 lb/bu |
| Field moisture estimate | Pass | `src/farmbench/engine/crop-completion.ts#estimateHarvestMoisture` -> `estimateCalibratedHarvestMoisturePct` |
| Moisture-coupled loss | Pass | `src/farmbench/engine/harvest-moisture.ts#moistureCoupledHarvestLossPct` |
| Shatter | Pass | `src/farmbench/engine/timing-curves.ts#shatterLossFactor` in `applyHarvestCompletion` |
| Lodging | Pass | live `src/farmbench/engine/yield.ts#lodgingStressFactor`; `oats` susceptibility 0.8; legacy `lodgingLossFactor` advisory |
| Moisture discount | Pass | `src/farmbench/engine/harvest.ts#moistureDiscountCents`; `elevatorScaleShrink` |
| 32 lb/bu in bushel accounting | Pass | `harvestTestWeightLbPerBu` via `grainTestWeightBand` resolves the oats 32 lb/bu profile; lot unit is `bu`; `src/farmbench/core/units.ts#BUSHEL_WEIGHT_POUNDS.oats` = 32 |
| Drydown forecast | Pass | `get_field_harvest_outlook`; `harvestExplainView` |
| Sprout / mould | Pass | storage-sensitive flag + storage quality at harvest + `mycotoxinRiskIndex` (stage 11) |

## Trace

`harvest_field` -> `createHarvestWorkOrder` -> scheduler -> `applyCropWorkOrderCompletion` -> `applyHarvestCompletion` -> moisture/delay/shatter/lodging -> `harvestToInventory` -> lot -> `settledLotPriceCents`.

## Findings

- OA-04 (Medium): the Jul 5-25 oats harvest window is advisory; `src/farmbench/tools/registry-work-order-harvest.ts` enforces `OUTSIDE_HARVEST_WINDOW` only for dry bean, sugar beet or year-offset crops. An out-of-window oats harvest only receives `src/farmbench/tools/work-order-planning.ts#outsideCatalogWindowWarning`.

## Notes

No oats-specific shatter constant exists; it uses the generic `shatterLossFactor(moisture, daysDelayed)`, which is live. No runtime probe.
