# Stage 3 — Nutrition: good and bad

**Result: fully functional.** Evidence class: source-verified (static).

## Gate assessment

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | pass | Fertilizer/manure/lime tools and soil-N/P/K reads are provider-visible. |
| Reachable | pass | Opening state has cash and inputs; modest 40 lb N plan is affordable. |
| Executed | pass | `fertilizerNutrientApplication` → `applyCropNutrientUptake` → harvest export are live calls. |
| Effective | pass | N/P/K pools move; `nitrogenStressFactor` responds at the 40 lb/ac target; excess N raises moisture and cuts set. |
| Observable/recoverable | pass | soil N/P/K, lime status, denitrification and uptake views published. |
| Settled/durable | pass | soil pools persist; harvest export debits the pool with mass balance. |
| Repeatable/economical | pass (source) | manure setbacks and label/PHI/REI gates live; no money mint. |

## Complete trace

| Attribute | Current reality | Exact source symbol | Class |
|---|---|---|---|
| Public tool/action + schema | fertilizer application, manure, lime, `get_field_status` soil block | `tools/registry/inputs.ts`, `manure.ts`, `field-work.ts` | source-verified |
| Registration/availability | domain `inputs`/`field-work`; cash/inventory gates via `availableToolsForState` | `tools/registry.ts:1054–1088` | source-verified |
| Handler | `fertilizerNutrientApplication` → `applyCropNutrientUptake` | `engine/fertilizer.ts:50`; `crop-nutrients.ts:189`; `crop-operations.ts:570` | source-verified |
| Engine mutation | N/P/K uptake from soil pool; `settleCropNutrientsAtHarvest` exports net removal, returns residues | `crop-nutrients.ts:328`; callers `crop-completion.ts:1572`, `crop-completion-harvest.ts:830`, `crop-zone-commit.ts:633` | source-verified |
| Scheduler/Night caller | per-tick uptake and `dailyDenitrificationLossKgHa` at Night | `soil.ts:603,911`; `observability.ts:2673` | source-verified |
| Persisted state/invariants | soil N/P/K, amendment credits capped by `persistenceDays × 4` ticks; mass balance asserted | `crop-nutrients.ts#amendmentNitrogenCreditPerTick`; `soil.ts#nutrientMassBalance:1015,1138` | source-verified |
| Observation/alert | soil N/P/K, `phQualityFactor`, lime status, denitrification, water/N stress | `observability.ts:591–599,654,2673`; `observe-views.ts:3660` | source-verified |
| Ledger/NAV settlement | input cost posted through `postLedgerEntry`; no credit without application | `engine/ledger.ts:150` | source-verified |
| Exact symbols | `fertilizerNutrientApplication`, `applyCropNutrientUptake`, `cumulativeBetaUptake`, `betaUptakePeak`, `nitrogenStressFactor`, `settleCropNutrientsAtHarvest` | `fertilizer.ts:50`; `crop-nutrients.ts:189,328`; `nutrient-demand.ts:613,679`; `yield.ts:104` | source-verified |

## Evidence matrix

| Claim | Source symbol | Class | Status |
|---|---|---|---|
| 40 lb/ac reference N is the live sufficiency target | `dry_bean.json:103`; `crop-completion.ts:513–517` (`cropUptakeBaseline('dry_bean')`, fixation adjustment) | source-verified | pass |
| Beta uptake shape moves N/P/K over thermal time | `nutrient-demand.ts#cumulativeBetaUptake:613`, `#betaUptakePeak:679` (dry_bean shapes `:89,218,350`) | source-verified | pass |
| `nitrogenStressFactor` responds at lower target | `yield.ts:104`; `crop-nutrients.ts:255–260` (single N-sufficiency writer) | source-verified | pass |
| Over-application delays maturity / raises moisture, cuts set | `crop-nutrients.ts#excessNitrogenHarvestOverlay`; `crop-operations.ts:25` (dry-bean fruit-set penalty above 1.25× N) | source-verified | pass |
| Fall N on wet ground lost via denitrification / mass balance | `soil.ts#dailyDenitrificationLossKgHa:911`, `#nutrientMassBalance:1015` | source-verified | pass |
| Manure plan respects setbacks; failed spray programme respects label/PHI/REI | `tools/registry/manure.ts`; `application-constraints.ts#RESISTANCE_ACCRUAL_PER_SAME_MODE_PASS`; `crop-completion-harvest.ts:317–339` | source-verified | pass |

## Findings / resolved
No open findings. The advisory-only `waterStressFactor` lead is resolved (see findings-and-fixes.md); live water stress uses `WATER_STRESS_KY`.
