# Stage 08 - Harvest timing: right, too early, too late

**Verdict: Fully functional.** Produce fruit-water handling, frost injury, holding state, immature grading and a 7-day read are all live before and at harvest. No finding in this stage.

## Claim under test

Harvest window Oct 1-20, before a hard frost. Early means immature fruit, poor colour/sugar, high water and an immature-grade dock; late means frost-killed vines/fruit, chilling injury, field rot and mud. `estimateFieldHarvestMoisturePct`, `moistureCoupledHarvestLossPct`, `drydownMoisture` and `moistureDiscountCents` must be consumed where a produce grading path applies, the fresh-market grade must not be priced as grain moisture, and a frost/drydown forecast must be published before booking hand labour.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Harvest window | Present | `pumpkin.json` Oct 1-20, `year_offset: 0`; outside-window is a non-blocking warning | source-verified |
| Produce moisture profile | Present | Typical 85-90% fruit water, ideal 80-85%, `field_drydown_rate_pct_per_day: null` (no grain drydown) | source-verified |
| Field moisture / produce branch | Live | `estimateHarvestMoisture` returns the produce profile band with basis "catalog produce fruit-water profile (no field drydown)"; `harvestQualityOverlay` produce branch sets `moisturePct: null` and `testWeight: null` so grain moisture math is not applied | source-verified |
| Moisture-coupled loss | N/A for produce | `crop-completion-harvest.ts` skips `moistureCoupledHarvestLossPct` for `handling_class === 'produce'` (fruit water is priced by the immature grade, not a bushel dock) | source-verified |
| Drydown | N/A | No field drydown for pumpkin; `predictedHarvestMoisture` publishes the catalog profile band instead | source-verified |
| Moisture discount | Not applied to produce | `moistureDiscountCents` is the grain/elevator preview; pumpkin prices through produce grade and unit value | source-verified |
| Immature grade | Live | `harvestQualityOverlay` produce branch marks `immature` when the stand is not mature and fruit water exceeds the ideal max, with value factor 0.85 | source-verified |
| Frost injury | Live | `pumpkinFrostInjuryPct` from sub -1 C nights in the prior fortnight, `pumpkinFrostGradeCeiling`, quantity and value haircuts | source-verified |
| Holding state at harvest | Live | Produce `storageQuality` stamped (handling class, storability, stored day) so Night rot can age it | source-verified |
| Frost/drydown forecast before labour | Live | Harvest booking publishes `forecastMinC`/frost override; `get_field_status` publishes `predictedHarvestMoisture` and frost projection | source-verified |

## Trace

- Booking: `harvest_field` -> `createHarvestWorkOrder` -> `weather.ts#frostHarvestGate` (explicit override for frost-sensitive harvests, persisted on `WorkOrderEffectData`).
- Settlement: `applyHarvestCompletion` -> `harvestQualityOverlay` (produce branch) -> `harvestToInventory`.
- Zoned: `settleZonedHarvest` -> `harvestQualityOverlay` with frost nights derived the same way.
- Persisted: lot `valueCents`, `grade`, `storageQuality`, `bruisePct`; no grain moisture/test weight for produce.
- Observation: `get_field_status.predictedHarvestMoisture`, frost projections.

## Notes

- Because the produce profile has `field_drydown_rate_pct_per_day: null`, the prompt's `drydownMoisture`/`moistureDiscountCents` checks do not apply to pumpkins; the fresh-market grade is not silently priced as grain moisture (`moisturePct` stays null on the lot). That is the correct design, not a gap.
- Harvest before a hard frost is enforced as a priced frost gate with an override, not a hard calendar lock.
