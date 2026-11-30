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

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **application**, the current source is fully functional at the source-wiring level: `engine/soil.ts#createSoilTestRecord`, `engine/strip-trials.ts#stripTrialAlerts/#stripTrialYearReady`, `engine/crop-zones.ts#zoneStandPlanterParity`, `engine/credit.ts#lenderStandingTermFactor`, `engine/scoring.ts#computeNav`. The entity-level caveat (CLN-01 (Overdraft distress fee compounds nightly) SM-03 (Advertised NAV delta does not match `computeNav`)) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.
