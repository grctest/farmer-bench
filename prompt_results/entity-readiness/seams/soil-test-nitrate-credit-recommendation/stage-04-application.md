# Stage 4 — Application

Verifies the fertiliser order debits inventory and cash once and uptake sees the credited pool.

| Claim | Evidence | Class |
|---|---|---|
| Order books cost and inventory | `tools/registry-work-orders.ts` fertilize path validates rate/acres (`:1159-1189`) and reserves via fertilizer stock before posting | source-verified |
| Credited pool is the uptake input | `engine/crop-nutrients.ts#applyCropNutrientUptake:187` reads `field.soil`, the same object written by `settleSoilTestNitrateCredits:538` | source-verified |
| Live uptake caller | `engine/agronomy.ts:908` calls `applyCropNutrientUptake(amendedSoil, field.cropStand, cropGdd)` per tick | source-verified |
| No order reads test record | `lat.md/precision-agronomy.md#Soil testing` explicitly states the agent must carry the number into the rate | committed-artifact |
| Rate below credited target only warns | `registry-work-orders.ts:1117-1121` emits `corn_on_corn_underfed`; no hard gate | source-verified |

**Trace:** Night credit → `field.soil.nitrateNitrogenKgHa` → agronomy tick → `applyCropNutrientUptake` → sufficiency/quality. Order → inventory/cash debit (independent of the credit).
**Verdict:** PARTIAL — the credit is economically effective in uptake, but application is not *bound* to the recommendation (STN-01 consequence).
