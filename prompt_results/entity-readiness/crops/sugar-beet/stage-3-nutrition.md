# Stage 3 — Nutrition: good and bad

**Stage verdict: Fully functional (mechanics), with an observability caveat.** N at
150 lb/ac, uptake shape, harvest export, denitrification and mass balance are all live
and reach persisted soil state; N's effect on sucrose is real through `sugarBeetQuality`.
The agent cannot see a sucrose trajectory (SB-01).

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate(s) |
|---|---|---|---|
| Reference N 150 lb/ac | `sugar_beet.json:103` (`nitrogen_reference_lb_ac`) | source-verified | Exposed |
| Product → N/P/K | `src/farmbench/engine/fertilizer.ts#fertilizerNutrientApplication` called `src/farmbench/engine/crop-operations.ts:215` | source-verified | Executed |
| Uptake shape | `src/farmbench/engine/nutrient-demand.ts#cumulativeBetaUptake:536`, `#betaUptakePeak:606` | source-verified | Effective |
| Live uptake | `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake` called `src/farmbench/engine/agronomy.ts:754` | source-verified | Executed/Effective |
| Harvest export | `src/farmbench/engine/crop-nutrients.ts#settleCropNutrientsAtHarvest` called `crop-completion.ts:873`; capped by available soil pool (per `lat.md/crops.md#Yield and harvest`) | source-verified | Settled |
| N → sucrose | `src/farmbench/engine/crop-quality.ts#sugarBeetQuality:150-157` subtracts N above 150; value factor `:169-173` | source-verified | Effective |
| Denitrification / mass balance | `src/farmbench/engine/soil.ts#dailyDenitrificationLossKgHa:571`, `#nutrientMassBalance:1006` | source-verified | Effective |
| `nitrogenStressFactor` | `src/farmbench/engine/yield.ts#nitrogenStressFactor:97`, aliased `:177`; live N stress is `soil.ts#nitrogenStress` via `agronomy.ts:1241` (`legacyWaterQuality` uses soil water, not N) | source-verified | Effective (indirect) |

## Full trace

- **Public tool / action + schema**: `fertilise_field` / `apply fertilizer` (`field_work` or `inputs` domain, args `fieldId|productId|rateLbPerAcre|unit|timing|incorporation`) routed through `src/farmbench/tools/registry/inputs.ts` and work-order variants; `get_field_status` (`observe`) exposes `soil.nitrogenKgHa` (`observability.ts:260`) and `limeStatus` (`:272`).
- **Registration / availability predicate**: registered once per domain in `TOOL_REGISTRY`; phase `M/A`, no specialty-domain predicate; inputs availability in `availableToolsForState` (SV).
- **Handler**: `applyFertilizerWorkOrder` → `fertilizerNutrientApplication` (`crop-operations.ts:215`), applies N/P/K to soil pools; stale-lime and carryover tracked on `FieldState.lime`.
- **Engine mutation**: `applyCropNutrientUptake` (`agronomy.ts:754`) draws stage-shaped N/P/K during growth; `settleCropNutrientsAtHarvest` (`crop-completion.ts:873`) exports and caps by pool; `dailyDenitrificationLossKgHa` in Night soil flux (`soil.ts:571`).
- **Scheduler / Night caller**: fertilizer work order bound by `runScheduler` (`scheduler/index.ts`); uptake applied in `createAgronomySystem` per tick (`agronomy.ts:754`); denitrification in `updateSoilWithFlux`.
- **Persisted state + invariants**: soil N/P/K pools on `FieldState`; `nutrientMassBalance` reconciliation (`soil.ts:1006`); crop-stand `soilNutrientUptakeKgHa` (`phenology.ts:235-239`); invariants validate safe-integer/non-negative soil values.
- **Observation / alert**: `get_field_status` soil N/P/K/pH/lime; no sugar % readout (SB-01).
- **Ledger / NAV settlement**: fertilizer cost posts to ledger; soil N/P/K signed NAV adjustment in `scoring.ts#environmentalQualityBreakdown`.
- **Evidence class**: source-verified.

## Gate assessment

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass |  |
| Reachable | Pass | 150 lb/ac affordable from opening cash (source-only; economic viability deferred). |
| Executed | Pass | Handler + scheduler + Night flux all call live helpers (SV). |
| Effective | Pass | N above 150 cuts sugar and value factor; stale lime / carryover / denitrification live. |
| Observable/recoverable | **Partial** | Soil pools visible; sucrose response invisible (SB-01). |
| Settled/durable | Pass | Export reconciles and survives ticks. |
| Repeatable/economical | Pass (tech) | Economics not crop-proven (SB-10). |

Findings: **SB-01** (caveat). No standalone nutrition defect beyond observability.
