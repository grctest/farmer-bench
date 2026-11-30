# Stage 2 — Storage decay

Verifies grade and temperature change on the documented Night cadence and survive the year boundary.

| Claim | Evidence | Class |
|---|---|---|
| Night decay writer | `engine/crop-quality.ts#advanceStoredCropQuality:1005` returns regraded lots with bounded `storageLossPct` | source-verified |
| Live Night caller | `engine/agronomy.ts:1581` calls the pass in the agronomy Night path | source-verified |
| Grain regrade in place | `:1191-1204` regrades `malting`/`feed` via `grainGradeAfterStorageDays` without a second shrink charge | source-verified |
| Forage/produce/flower branches | `:1092-1150` cover forage monthly bands, produce holding loss and flower vase life | source-verified |
| Durable and capped | `storageLossPct` clamped to 0.95; zero-quantity lots dropped so daily-total invariants hold (`lat.md/crops.md`) | source-verified, committed-artifact |
| Temperature not rewritten | no `grainTemperatureC` assignment in the decay pass; risk reader `drying.ts#lotBinTemperatureC` consumes the persisted stamp — SD-03 | source-verified |

**Trace:** Night → `advanceStoredCropQuality` → lot `grade`/`valueCents`/`storageLossPct` → `effectiveGradeForLot` → settlement.
**Verdict:** PASS with SD-03 (grade decays; temperature is harvested-stamped, not nightly advanced).

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **storage decay**, the current source is partially functional: `engine/lender.ts#recordWarehouseReceipt/#warehouseReceiptKey`, `engine/crop-quality.ts#publishedTestWeightBandForCrop/#harvestGradeForCrop/#advanceStoredCropQuality`, `engine/storage-logistics.ts#binMixingDecision`, `engine/drying.ts#dryGrainLot`, `engine/credit.ts#lenderStandingTermFactor`, `engine/scoring.ts#computeNav`. The open item on this stage is CLN-01 (Overdraft distress fee compounds nightly) SM-03 (Advertised NAV delta does not match `computeNav`). No runtime provider or full test suite was run.
