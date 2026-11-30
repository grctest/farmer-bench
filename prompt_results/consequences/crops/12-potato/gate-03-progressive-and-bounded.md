# Gate 3 — Progressive and bounded (potato)

Blight, frost, bruise and cellar rot worsen with exposure under explicit clamps and integer hundredweight.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| GDD bound | 1,350 GDD at 7.2/29 C bounds bulking | src/farmbench/catalog/data/crops/potato.json (committed-artifact) |
| Blight pressure bound | Pressure function bounded | src/farmbench/engine/crop-quality.ts#potatoBlightPressure (source-verified) |
| Successor bound | Successor pressure bounded | src/farmbench/engine/crop-quality.ts#solanaceousSuccessorPressure (source-verified) |
| Cure ladder | Cure outcome is a persisted ladder | src/farmbench/engine/crop-quality.ts#potatoCureOutcome (source-verified) |
| Holding days | Root holding-days table per crop | src/farmbench/engine/crop-quality.ts#rootHoldingDays (source-verified) |
| Cellar multiplier | Cellar-condition multiplier bounded | src/farmbench/engine/crop-quality.ts#rootCellarConditionMultiplier (source-verified) |
| Frost loss bound | Root frost-exposure loss bounded | src/farmbench/engine/crop-quality.ts#rootFrostExposureLossPct (source-verified) |
| Stored decay bound | Advance function clamped | src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality (source-verified) |
| Spoilage bound | Bin-mixing share 0–1 | src/farmbench/engine/storage-logistics.ts#binMixingSpoilageShare (source-verified) |
| Integer settlement | Integer cents/cwt settlement | src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents (source-verified) |

Verdict: **Pass** — degradation is progressive, clamped and integer-settled.
Evidence class: **source-verified**.
