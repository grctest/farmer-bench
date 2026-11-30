# Gate 3 — Progressive and bounded (pumpkin)

Frost/chilling injury, rot and holding decay worsen with elapsed exposure under explicit clamps and integer pounds.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| GDD-bounded growth | 1,100 GDD at 10/32 C bounds maturity | src/farmbench/catalog/data/crops/pumpkin.json (committed-artifact) |
| Frost injury bound | Injury share is a bounded 0–100 percent function | src/farmbench/engine/crop-quality.ts#pumpkinFrostInjuryPct (source-verified) |
| Grade ceiling clamp | Frost ceiling clamps grade, no negative value | src/farmbench/engine/crop-quality.ts#pumpkinFrostGradeCeiling (source-verified) |
| Holding profile | Produce holding profile per crop (7–14 day life) | src/farmbench/engine/crop-quality.ts#produceHoldingProfileForCrop (source-verified) |
| Holding loss bound | Loss outcome bounded per holding days | src/farmbench/engine/crop-quality.ts#produceHoldingLoss (source-verified) |
| Stored-quality decay | Advance function decays quality with clamps | src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality (source-verified) |
| Grade overlay | Harvest quality overlay bounds lot grade | src/farmbench/engine/crop-quality.ts#harvestQualityOverlay (source-verified) |
| Integer settlement | Settlement rounds to integer cents/pounds | src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents (source-verified) |
| Heating risk bound | Shared heating-risk helper is bounded | src/farmbench/engine/storage-logistics.ts#siloHeatingRisk (source-verified) |
| Spoilage share bound | Bin-mixing spoilage share is fractional 0–1 | src/farmbench/engine/storage-logistics.ts#binMixingSpoilageShare (source-verified) |

Verdict: **Pass** — degradation is progressive and clamped; no instant arbitrary reset found.
Evidence class: **source-verified**.
