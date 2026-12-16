# Stage 10 - Byproducts and manure

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `apply_manure` (`src/farmbench/tools/registry/manure.ts#manureToolEntries`) | source-verified | pass |
| Reachable | Manure domain activates on a filed MMP (`src/farmbench/engine/active-domains.ts#activeDomains`) or a storage seam | source-verified | pass |
| Executed | `src/farmbench/engine/manure-application.ts#calculateManureNutrients` converts mass to N/P/K; `manureSetbackCheck` and `manureWinterSpreadAssessment` gate | source-verified | pass |
| Effective | Layer daily manure is 0.025 kg/head/day in `animals.json`, matching `SPECIES_LIFECYCLE_BASELINES.layer.manureKgPerHeadPerDay` in `src/farmbench/engine/calibrated-livestock.ts`; accumulation reaches the pool via `advanceHerdForTick` | source-verified (values); persistence not re-probed | partial |
| Observable | `manureAlerts` and `get_waste_status` publish storage/duty state | source-verified | pass |
| Settled | Application debits stored volume and credits soil nutrients once (`removeManureFromPool` / `drawManureFromStorage`) | source-visible; not re-probed | unproven |
| Repeatable | `assertManureStorageMassConservation` checks facility levels within 1 kg | source-verified | pass |

**Trace.** herd tick manure -> herd pool -> storage facility (optional) -> `apply_manure` -> setback/winter gates -> soil N/P/K.

**Verdict.** Partial: the manure stream and nutrient math are modelled and invariant-checked; a fixed-seed persistence check across the phase boundary was not run.
