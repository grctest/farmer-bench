# 6. Manure overlap — Partially functional (reachability-limited)

Seed/ruleset/horizon: not re-probed / single / 365d. Opening scenario not probed; livestock opening makes apply_manure reachable only with herd.

| Tool/schema | Registration | Handler | Mutation | Night caller | Persisted | Observation | Ledger | File:symbol | Evidence | Verdict |
|---|---|---|---|---|---|---|---|---|---|---|
| apply_manure `*` | manure.ts:755 order19 domain field_work | applyManure handler (manure.ts) → calculateManureNutrients (manure-application:456), manureVolatilizationLossFraction:313, manureIncorporationTiming | soil N/P/K pools + compliance record | incorporation timing in calc | manureApplicationRecords (fieldId, yearOneAvailableNitrogenLb, acres, efficacy) read by MRTN tool observe:795-816 | record + soil pools | labor/machinery NOT modeled (description:760) | engine/manure-application.ts#calculateManureNutrients:456 #manureVolatilizationLossFraction:313; tools/registry/manure.ts#manureToolEntries:751 | source-verified | partial |

Double-count guard: MRTN tool reports manureLbAc as manure_soil_pool creditKind but appliedToBand:false (observe:869-883) — disclosed, not subtracted. Builder authoritativeCredited (corn-on-corn only) accepts manureLbNPerAcre input (nutrient-recommendations:562) but builder call site passes only previousCrop+nitrate (registry-work-orders:1410-1413) — manure credit never reaches credited rate, so warning can overstate need on manured fields. No livestock enterprise added by this persona; on crop-only opening apply_manure fails herd/manure prerequisites (description requires herd_id + accumulated manure). Finding folded into V29-04R.
