# Stage 8 — Harvest timing: right, too early, too late (oats)

**Stage result: partially functional** (OA-03, Medium — window advisory only).
Persona: seed `1`, `realism_v1`, `standard`, 365 d. Source-verified; runtime not re-probed.

## Complete trace

| Gate | Current reality | Exact source symbol | Evidence class |
|---|---|---|---|
| Exposed | `get_crop_guide` publishes `harvest.window` Jul 5–25; `get_field_status` publishes predicted harvest moisture, stage, maturity and a harvest enabling tool. | `observability.ts#getCropGuide`, `#getFieldStatus` ~1189–1198; `w3-read-tools.ts#predictedHarvestMoistureFor` | source-verified |
| Reachable | `harvest_field` books a work order; outside-catalog-window is a **non-blocking** warning, not a refusal (OA-03). | `work-order-planning.ts#outsideCatalogWindowWarning` (266–289); `registry-work-order-harvest.ts` 625–665 | source-verified |
| Executed | Harvest completion calls `estimateHarvestMoisture`, `harvestTestWeightLbPerBu`, `moistureCoupledHarvestLossPct`, `daysBeforeMaturityForStand` and shatter/lodging stress paths. | `crop-completion-harvest.ts` 755, 807, 1384; `crop-completion.ts#estimateHarvestMoisture` (602), `#daysBeforeMaturityForStand` (587); `harvest-moisture.ts#moistureCoupledHarvestLossPct` | source-verified |
| Effective | Moisture model: typical 14–18%, ideal 12.5–13%, safe 12–13%, severe 16%, 32 lb/bu — all from the oats grain-handling profile. | `catalog/data/grain-handling.json#oats` (72–91); `crop-completion.ts#estimateHarvestMoisture` 650–690 | source-verified |
| Effective | Too early → high moisture, drying fee/dockage, shrink and immature-grain dock; too late → shatter/lodging, sprout, and mould risk via the 32 lb/bu mould coefficient. | `harvest.ts#moistureDiscountCents`, `#drydownMoisture`; `harvest-moisture.ts#moistureCoupledHarvestLossPct`; `yield.ts#lodgingStressFactor`; `drying.ts#mycotoxinCoefficientForProfile` (50/32 → 1.56) | source-verified |
| Effective | The named `estimateFieldHarvestMoisturePct` is **not** the live authority (OA-05, Low); `estimateCalibratedHarvestMoisturePct` in the same module drives settlement and the 7-day forecast. | `harvest-moisture.ts#estimateFieldHarvestMoisturePct` (30, no callers), `#estimateCalibratedHarvestMoisturePct` (270, called `crop-completion.ts` 678, `quotes.ts` 1132, `w3-read-tools.ts` 194) | source-verified |
| Effective | 32 lb/bu used in lot bushel accounting/grade (not inherited 56/60): `grainTestWeightBand` derives 30–36 lb/bu, `harvestGradeForCrop` uses crop band and floor 32. | `crop-quality.ts#grainTestWeightBand` (2754), `#topGradeFloorForCrop` (2733); `crop-completion-harvest.ts` 1382–1463 | source-verified |
| Observable | Drydown forecast visible before booking the combine (`predictedHarvestMoisture` in field status, 7-day horizon). | `w3-read-tools.ts#predictedHarvestMoistureFor`; `observability.ts` 1190 | source-verified |
| Settled | Moisture/dock/grade persisted on the lot once per completion; grade flows through `settledLotPriceCents`/`GRADE_DISCOUNTS`; no cash mint on rejection. | `crop-completion-harvest.ts#applyHarvestCompletion`; `market-sale-paths.ts#settledLotPriceCents`; `grade-discounts.ts#GRADE_DISCOUNTS` | source-verified |

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Jul 5–25 window published | source-verified | `oats.json`, `getCropGuide` |
| OA-03: window advisory, not enforced | source-verified | `work-order-planning.ts#outsideCatalogWindowWarning`, `registry-work-order-harvest.ts` 625 |
| 14–18 / 12.5–13 / 12–13 / 16% and 32 lb/bu | source-verified | `grain-handling.json#oats` |
| early/late penalties priced | source-verified | `harvest.ts`, `harvest-moisture.ts`, `drying.ts` |
| drydown forecast visible | source-verified | `predictedHarvestMoistureFor` |
| 32 lb/bu in lot accounting | source-verified | `crop-quality.ts#grainTestWeightBand`, `harvestGradeForCrop` |

## Notes

The absence of a hard window gate is a deliberate cross-crop design (`outsideCatalogWindowWarning`
is documented as non-blocking); it is reported as OA-03 because the prompt treats the
oats harvest window as a defining trait and the current source does not enforce it.
