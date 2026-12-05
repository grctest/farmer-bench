# 1. Orientation — Partially functional

Seed/ruleset/horizon: not re-probed / single / 365d. Source-verified.

| Tool/schema | Registration | Handler | Mutation | Night caller | Persisted | Observation | Ledger | File:symbol | Evidence | Verdict |
|---|---|---|---|---|---|---|---|---|---|---|
| get_field_status `*` | observability:458 | field builder | read | agronomy tick | soil N/P/K pools, pH, OM | pools + trafficability | none | engine/soil.ts#createSoil,#updateSoilWithFlux (lat crops#Soil) | source-verified | pass |
| get_soil_status `*` | observability:2186 | soil status | read | mineralization/denitrification in tick: soil.ts#dailyNitrogenMineralizationKgHa,#dailyDenitrificationLossKgHa,#nutrientMassBalance | activeOrganicN etc | mineralization fields | none | tools/registry/observability.ts:2186 | source-verified | pass |
| get_soil_report `*` | observe:907 | soil-test history | read | settleSoilTestNitrateCredits Night (lat precision-agronomy) | field.soilTests[] | completed vs pending (soilTestResultAvailable:440) | test cost at booking | engine/soil-test.ts#soilTestResultAvailable:440 | source-verified | pass |
| get_nutrient_status `*` | observability:2468 | nutrient status:2468-2521+ | read | uptake tick | sufficiency Liebig min | N/P/K sufficiency, enabling get_corn_mrtn…:2545 | none | engine/soil.ts#nutrientSufficiency | source-verified | pass |
| get_nitrogen_balance `*` | observability:2558 | balance:2560-2605 | read | flux tick | pools | seasonPrecip, rainMmLast48h persisted-read:610 | none | observability.ts:2558 | source-verified | pass |

Distinguishability: soil-test nitrate (ppm→kg/ha via soilTestPpmToKgHa, soil-test.ts:509-513) vs total soil N pool vs sufficiency are separate reads; lime/pH via soil report + applyLime path. Credit-relevant history: fieldHistory last crop used by MRTN tool (observe.ts:788) and builder (registry-work-orders.ts:1404). Partial because orientation does not surface builder's credited rate (stage 2).
