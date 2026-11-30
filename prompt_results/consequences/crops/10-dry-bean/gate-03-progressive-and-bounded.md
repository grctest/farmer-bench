# Gate 3 — Progressive and bounded (dry bean)

Pod shatter, shrink, bin spoilage and mycotoxin risk worsen with exposure under explicit clamps and integer pounds/bushels.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Shatter deadline | Named deadline day constant | src/farmbench/engine/crop-quality.ts#DRY_BEAN_SHATTER_DEADLINE_DAY (source-verified) |
| Shatter loss bound | Shatter pounds bounded 0–ceiling | src/farmbench/engine/crop-quality.ts#dryBeanPodShatterLb (source-verified) |
| Heat ceiling | Bean max air-temp constant (35 C) | src/farmbench/engine/drying.ts#DRY_BEAN_MAX_DRYING_AIR_TEMP_C (source-verified) |
| Heat damage bound | Damage share fractional 0–1 | src/farmbench/engine/drying.ts#cropHeatDamageShare (source-verified) |
| Recovery clamp | One bounded recovery step, never full restore | src/farmbench/engine/drying.ts#clampDryBeanHeatRecovery (source-verified) |
| Shrink bound | Night shrink loss bounded | src/farmbench/engine/drying.ts#grainNightShrinkLoss (source-verified) |
| Bin spoilage bound | Spoilage bushels bounded | src/farmbench/engine/storage-logistics.ts#binSpoilageLossBu (source-verified) |
| Heating risk bound | Heating risk 0–1 | src/farmbench/engine/storage-logistics.ts#siloHeatingRisk (source-verified) |
| DON risk bound | Adjusted mycotoxin risk bounded | src/farmbench/engine/crop-quality.ts#donAdjustedMycotoxinRisk (source-verified) |
| Integer settlement | Integer cents/pounds settlement | src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents (source-verified) |

Verdict: **Pass** — degradation is progressive, clamped and integer-settled.
Evidence class: **source-verified**.
