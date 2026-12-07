# Stage 11 - Death, disposal and disease failure

**Verdict: Partially functional** (source-verified; not runtime-probed).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Baseline mortality | `SPECIES_LIFECYCLE_BASELINES.broiler.dailyMortalityRate = 0.0007` consumed by `settleMortality` (`src/farmbench/engine/livestock-tick-helpers.ts#settleMortality`) | source-verified |
| Head removal | herd `head` decremented in the tick; death movements recorded | source-verified |
| Depopulation | `src/farmbench/engine/livestock-reportable.ts#depopulationPlan` removes the herd and pays indemnity from removed value | source-verified |
| Deadstock | `DEADSTOCK_NOT_SALEABLE` shared by `manage_livestock` and `src/farmbench/tools/registry/animal-care.ts#animalCareEntries` | source-verified |
| Invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` -> `invariants-livestock.ts` + `manure-invariants.ts`; no poultry batch rule | source-verified |

## Findings

- BR-F05 (batch counts, stage 6) also applies here.
- BR-F02 (HPAI order, stage 5) also applies.
- BR-F07: a `finish` batch with 0 head remains in `poultryCycle.batches`; `layerProductionFactor` clamps on live head so no eggs/meat are minted, but no invariant prunes empty batches.
