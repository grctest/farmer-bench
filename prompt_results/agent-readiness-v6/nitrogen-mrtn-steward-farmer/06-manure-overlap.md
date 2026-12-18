# Stage 6 - Manure overlap

**Evidence basis:** rulesetId `realism_v1`; opening scenario `standard` (opening seed `''`); horizon 365 days / 1,460 ticks; run seed not fixed (source-only audit, no dispatcher probe).

**Verdict:** Partially functional (the application path is live; the credit consumed by MRTN does not match the nutrient actually applied).

## Evidence matrix

| Gate | Evidence | Class |
| --- | --- | --- |
| Exposed | `apply_manure` (`src/farmbench/tools/registry/manure.ts:841`, domain `field_work`, phase `'*'`), registered by `#manureToolEntries`. | source-verified |
| Reachable | The canonical opening carries a 60-head layer herd, so `herd.manureKg` accumulates and the tool is usable without adding an enterprise. No livestock expansion is needed. | source-verified |
| Executed | `applyManure` -> `calculateManureNutrients` -> `validateManureProfile` -> setback/winter/incorporation authorities -> soil write -> `DrawnApplicationRecord`. | source-verified |
| Effective | Profile/unit conversion is explicit (`MANURE_PROFILES`, `MANURE_NUTRIENT_UNITS`, `MANURE_PROFILE_BANDS`); volatilization by method/hours; soil receives efficacy-scaled N/P/K; the record keeps gross N with `efficacyFactor` explicit. | source-verified |
| Observable | `applicationRules` is a display-only projection of the same authorities; warnings (`winter_rule:*`, `frozen_ground:*`, `heavy_rain:*`, `incorporation_late:*`, setback warnings) and `ignoredArgs` are returned. | source-verified |
| Settled | Herd manure pool is debited once (`removeManureFromPool`, `storageDrawn: true`), soil pools credited once; no cash posting (labor/machinery not modeled). | source-verified |
| Recoverable | Malformed inputs are rejected before any soil/record write; unsafe applications are deliberately allowed with reduced efficacy and a recorded violation. | source-verified |

## Trace

- Tool: `src/farmbench/tools/registry/manure.ts#manureToolEntries`, `applyManure`.
- Engine: `src/farmbench/engine/manure-application.ts#calculateManureNutrients`, `#manureVolatilizationLossFraction`, `#manureIncorporationTiming`, `#manureSetbackCheck`, `#manureWinterSpreadAssessment`.
- MRTN overlap: `src/farmbench/engine/nutrient-recommendations.ts#recordedManureNitrogenCreditLbNPerAcre`, consumed by `#cornNitrogenRecommendation` and by the `get_corn_mrtn_n_rate_band` handler (`src/farmbench/tools/registry/observe.ts:788`).

## Finding

- **N29-M6 (Medium):** the MRTN manure credit is `yearOneAvailableNitrogenLb / record.acres x efficacy`, while the soil receives `(yearOneAvailable - volatilized) x efficacy / field.acres`. With surface broadcast (40% volatilization) the credit is 1.67x the N actually applied, and a partial-acre application multiplies it again by `fieldAcres/acres`. The readout and the builder share the helper, so they agree with each other but not with the soil. Fix: credit the record's field-average settled N (or store `appliedNitrogenLb/fieldAcres` on the record) and keep one basis.
