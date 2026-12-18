# Stage 5 - Health and biosecurity

**Verdict: partial.** Health, disease, treatment and withdrawal are generic and persisted, and no caller can set a health label. But no treatment product is licensed for dogs, and deterrence reads only `healthPct`, so a diseased dog at high health keeps full protection. No breeding/gestation state can be created for the species.

## What the brief expects

- A real health state with treatment through `recordTreatment`, withdrawal or rest where applicable; a sick or dead dog stops contributing predation control.
- No caller can declare a dog healthy to bypass the seam; vaccination or health chores persist.
- No reproduction path: no breeding or gestation state can be created.

## What the source does

- **Health state:** `HerdState.healthPct` is bounded 0-100 by `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock`. It is written by the tick (`settleMortality`, `adjustedHealthPct`), treatments, and species chores (+1 for a walk). `spend_species_chore` never accepts a caller health value.
- **Disease:** `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` runs on the Night path for every herd with the generic pathogen pool (`#pathogensForHerd`: respiratory, enteric, mastitis, lameness; dairy adds HPAI). A dog can be infected, quarantined and treated like any herd. `#predationIntroductionMultiplier` feeds barn hygiene/carcasses into the same hazard.
- **Treatment:** `manage_livestock action=treat` -> `registry-livestock-husbandry.ts#treatLivestock` -> `livestock-health.ts#recordTreatment`. `livestock-husbandry.ts#assessTreatmentPrecision` consults `#TREATMENT_PRODUCT_RULES`; **no rule lists `guardian_dog`** in its species array, so `antibiotic`, `wormer`, `antibiotic-la`, etc. are refused with `PRODUCT_SPECIES_MISMATCH`. Only an unlisted product name is accepted ("unlisted product: recorded with the requested withdrawal").
- **Withdrawal:** `#checkLivestockSaleAllowed` / `#withdrawalTicksRemaining` gate the sale outlets on the longest outstanding course.
- **Deterrence and health:** `species-husbandry.ts#guardianWalkReduction` reads `head` and `healthPct` only (`healthFactor = (health - 40) / 30`, clamped). Active disease, clinical-sickness flags or `conditionScore` do not reduce deterrence. A dog at health 90 with an active infection still gives full 0.55.
- **Death:** a killed dog has `head: 0` and `headFactor = 0`, so protection is 0; the walk stamp is cleared by the predation kill path and by the daily mortality pass.
- **Reproduction:** `registry-livestock-sales.ts#breedingSpeciesForHerd` returns `null` for `guardian_dog`; `breedLivestock` rejects; `advanced-reproduction.ts#breedable` rejects with `WRONG_SPECIES`; `weanEligibility` excludes the species. No gestation/litter state can be created.

## Trace

| Step | Public surface | Registration / availability | Handler | Engine mutation | Night/tick caller | Persisted state | Observation | Ledger / NAV | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Disease advance | - | Night | `advanceHerdDisease` | severity, quarantine, prevalence | `advanceHerdForTick` | `HerdState.disease` | notices | mortality | source-verified |
| Vaccinate | `manage_livestock action=vaccinate` (husbandry) | order 81 | `#manageLivestockHusbandry` | vaccination record | Night coverage check | `vaccinations` | status | cost | source-verified |
| Treat | `manage_livestock action=treat` | order 81 | `#treatLivestock` | treatment record, withdrawal | sale gate reads it | `HerdState.treatments` | withdrawal countdown | fee | source-verified |
| Health/death | - | every tick | `settleMortality` | `healthPct`, head | `advanceHerdForTick` | `healthPct`, `head` | alerts | write-off | source-verified |
| Protection invalidation | - | predation/health reads | `guardianWalkReduction` | none | `predationRisk` at Night | reads `head`, `healthPct` | `guardianWalkEfficacyPct` | avoided loss | source-verified |
| Breeding | `manage_livestock action=breed` | order 81 | `#breedLivestock` | none (rejected) | - | none | `VALIDATION_ERROR` | none | source-verified |

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Health is bounded and state-owned | source-verified | `invariants-livestock.ts#assertLivestock` |
| Disease applies to dogs through the generic pool | source-verified | `livestock-disease.ts#pathogensForHerd` |
| No treatment rule licenses the dog | source-verified | `livestock-husbandry.ts#TREATMENT_PRODUCT_RULES` |
| Deterrence reads only head and health | source-verified | `species-husbandry.ts#guardianWalkReduction` |
| Breeding/sync/embryo reject the dog | source-verified | `breedingSpeciesForHerd`, `advanced-reproduction.ts#breedable` |
| A dead dog stops protecting | source-verified | `guardianWalkReduction` head factor; `advancePredationNight` clears stamp |

## Findings

- **GD-22 (Medium):** no licensed treatment product for guardian dogs.
- **Medium (part of GD-13/GD-15):** once the dog is registered for predation (required to assign), it is exposed to predator kills and disease like any prey herd, with no species exclusion.
- **Medium:** disease/clinical state does not reduce deterrence; only `healthPct` does.
- No caller-health bypass found; no reproduction seam exists.
