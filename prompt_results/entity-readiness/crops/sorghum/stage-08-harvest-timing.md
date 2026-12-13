# Stage 08 - Harvest timing: right, too early, too late (`sorghum`)

- **Verdict:** Partially functional
- **Evidence class:** source-verified; runtime **not re-probed**.
- **Prompt contract:** harvest Sep 15 - Oct 31; field moisture typically 20-26%, ideal 13-14%, safe 13-13.5%, 56 lb/bu, 18% severe gate; early = drying bill/shrink/immature/low test weight; late = shatter/lodging, sprout, mycotoxin, frost tail; `estimateFieldHarvestMoisturePct`, `moistureCoupledHarvestLossPct`, `drydownMoisture`, `moistureDiscountCents`, `shatterLossFactor`, `lodgingLossFactor` consumed and published; drydown forecast visible; 56 lb/bu used in moisture model and lot accounting.

## Claimed behaviour

Sorghum moisture should be estimated and priced, and a late frost-tail harvest should lose bushels and quality.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Harvest window | Pass (advisory) | `sorghum.json` Sep 15 - Oct 31; not enforced (SG-04) |
| Moisture bands | Pass | `grain-handling.json` sorghum typical 20-26, ideal 13-14, safe 13-13.5, severe 18, 56 lb/bu |
| Field moisture estimate | Pass | `src/farmbench/engine/crop-completion.ts#estimateHarvestMoisture` -> `estimateCalibratedHarvestMoisturePct` |
| Moisture-coupled loss | Pass | `src/farmbench/engine/harvest-moisture.ts#moistureCoupledHarvestLossPct` |
| Shatter | Pass | `src/farmbench/engine/timing-curves.ts#shatterLossFactor` in `applyHarvestCompletion` |
| Lodging | Pass | live `src/farmbench/engine/yield.ts#lodgingStressFactor`; sorghum susceptibility 0.7; legacy `lodgingLossFactor` advisory |
| Moisture discount | Pass | `src/farmbench/engine/harvest.ts#moistureDiscountCents`; `elevatorScaleShrink` (catalog shrink null for sorghum) |
| 56 lb/bu in lot accounting | Pass | `harvestTestWeightLbPerBu` via `grainTestWeightBand` resolves the sorghum 56 lb/bu profile; `unit: bu` |
| Drydown forecast | Pass | `get_field_harvest_outlook`; `harvestExplainView` |
| Frost tail / sprout | Pass | frost kill gate and harvest weather; storage-sensitive quality at harvest |

## Trace

`harvest_field` -> `createHarvestWorkOrder` -> scheduler -> `applyCropWorkOrderCompletion` -> `applyHarvestCompletion` -> moisture/delay/shatter/lodging -> `harvestToInventory` -> lot -> `settledLotPriceCents`.

## Findings

- SG-04 (Medium): the Sep 15 - Oct 31 sorghum harvest window is advisory. `src/farmbench/tools/registry-work-order-harvest.ts` enforces `OUTSIDE_HARVEST_WINDOW` only for dry bean, sugar beet or year-offset crops; sorghum gets `src/farmbench/tools/work-order-planning.ts#outsideCatalogWindowWarning`.

## Notes

`drydownMoisture` exists in `src/farmbench/engine/harvest.ts` and feeds the lot; the calibrated VPD drydown is corn-only (same structural note as soybean). No runtime probe.
