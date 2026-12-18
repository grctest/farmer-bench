# Stage 3 - Nutrition: good and bad (`corn_early`)

Fixed scenario: seed `1` (declared, not executed), ruleset `realism_v1`, canonical `standard` opening, 365-day horizon. No runtime probe: runtime-probed = none; runtime behaviour not re-probed.

## Evidence matrix

| Gate | Result | Evidence | Evidence class |
|---|---|---|---|
| Exposed - fertilizer application | pass | `fertilise_field` -> `createFertilizerWorkOrder` (`src/farmbench/tools/registry-work-orders.ts`), phase `M/A/E` (field-work.ts:589-592); rate ceiling `FERTILIZER_MAX_RATE_LB_PER_ACRE` through `fertilizerMaxRateLbPerAcre` (`src/farmbench/engine/nutrient-timing.ts`) | source-verified |
| Reachable - N reference 150 lb/ac, no auto credit | pass | `corn_early.json` `nitrogen_reference_lb_ac: 150` (corn: 148), `nitrogen_credit_lb_ac: null`; guide and order result publish it (`observability.ts:1806, 2275`; `registry-work-orders.ts:1687`) | source-verified |
| Effective - product rate -> N/P/K | pass | `fertilizerNutrientApplication` validates product ids (`src/farmbench/engine/fertilizer.ts`); `applyNutrients` mutates soil | source-verified |
| Effective - uptake curve aliased to corn | pass | `cropUptakeShapes('corn_early') = SHARED_CORN_SHAPES` (`src/farmbench/engine/nutrient-demand.ts:45-47`); `cumulativeBetaUptake`/`betaUptakePeak` distribute demand over elapsed GDD (`nutrient-demand.ts`); `applyCropNutrientUptake` draws each tick (`src/farmbench/engine/crop-nutrients.ts:189-319`; agronomy caller `agronomy.ts:1431-1433`) | source-verified |
| Effective - harvest export debits pools | pass | `settleCropNutrientsAtHarvest` computes removal, exports only net above in-season uptake, capped by the pool (`crop-nutrients.ts:328-388`); corn_early removal profile exists (`nutrient-demand.ts:302`) | source-verified |
| Effective - N stress falls with low sufficiency | pass | `nitrogenStressFactor((uptake + fixation) / potential)` inside `applyCropNutrientUptake` (`crop-nutrients.ts:258-261`); `nitrogenFruitSetFactor` includes `corn_early` and gates at VT (`crop-nutrients.ts:104-121`) | source-verified |
| Effective - lower ceiling does not reduce the N reference | pass | the 150 lb/ac reference is a catalog constant read independently of `yield_ceiling`; uptake baseline is 258 kg N/ha at a 200 bu/ac target (`nutrient-demand.ts:160-166`) | source-verified |
| Effective - denitrification / mass balance | pass | `dailyDenitrificationLossKgHa`, `nutrientMassBalance` (`src/farmbench/engine/soil.ts`), `wetSpringRetention`, `fallAnhydrousAllowed` (`nutrient-timing.ts`) | source-verified |
| Effective - split-N staging | pass | `splitNitrogenEfficacy` (0.67/0.75/1.0) through `nitrogenRetentionForApplication`; `splitNStagingNotes` annotates completed orders (`src/farmbench/tools/work-order-planning.ts`) | source-verified |
| Effective - lime corrects pH | pass | `applyLime` full credit at incorporated rate, 30% surface (`src/farmbench/engine/soil.ts`); `limeStaleStatus` within-horizon window | source-verified |
| Effective - manure plan respects setbacks | pass | `apply_manure` validates setbacks and winter rules, records violations with reduced efficacy (`src/farmbench/tools/registry/manure.ts`; `lat.md/machinery-labor.md`) | source-verified |
| Effective - ip_corn stewardship survives audit | partial | `requiresStewardshipAudit: true` on `ip_corn`; `stewardshipAuditPassed: !audit.blocked` derived from state (`src/farmbench/tools/registry/markets-specialty.ts:254-359, 355`); the programme is not advertised in the crop guide (CE-09) | source-verified |

## End-to-end trace

| Step | Authoritative symbol | Detail | Evidence class |
|---|---|---|---|
| Tool/schema | `fertilise_field` (and `apply_manure`, `apply_lime`) | rate in lb N/ac or product units; no caller price authority | source-verified |
| Registration/availability | `fieldWorkToolEntries` phase `M/A/E` | registered once | source-verified |
| Handler | `createFertilizerWorkOrder` | checks product expiry day, top-dress cutoff, split staging, under-feed warning vs MRTN credit | source-verified |
| Engine mutation | `applyFertilizerWorkOrder` -> `fertilizerNutrientApplication` -> `applyNutrients` | soil pool moves; ledger debits crop input/cash | source-verified |
| Scheduler/Night | agronomy `applyCropNutrientUptake` per tick; harvest `settleCropNutrientsAtHarvest` | demand spread over GDD; export at harvest | source-verified |
| Persisted state/invariants | `stand.soilNutrientUptakeKgHa`, soil N/P/K pools; `assertStateInvariants` sweeps non-negative pools | no corn_early-specific field | source-verified |
| Observation | `get_soil_report`, field status (nitrogen stress for sorghum only; Ky for all stands) | corn_early gets the shared Ky readout | source-verified |
| Ledger/NAV | fertilizer postings; soil N/P/K NAV bucket | standard | source-verified |
| Repeat path | second season | legume credit once per crop-year; no per-entity state |

## Findings

- **CE-16 (Low)** - the corn uptake baseline targets 200 bu/ac at 258 kg N/ha while the `corn_early` ceiling is 195 bu/ac; the shared reference is above the entity's own ceiling. Fix: derive the baseline target from the crop row (or document the shared reference). Positive: a ceiling-yield lot exports at least baseline removal. Negative: a mid-yield lot is unchanged.
- Nutrient magnitudes remain `provisional` via `nutrientCalibrationHooks` (Liebig P/K, MRTN band pending external review) - disclosed, not a defect.

## Verdict

**Fully functional** (technical support). The crop draws, stresses and exports nutrients on the shared corn curve; the 150 lb/ac reference is published and not silently reduced by the 195 ceiling.
