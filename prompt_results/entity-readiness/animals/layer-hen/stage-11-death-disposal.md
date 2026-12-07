# Stage 11 - Death, disposal and disease failure

**Verdict: Partially functional** (source-verified; not runtime-probed).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Baseline mortality | `SPECIES_LIFECYCLE_BASELINES.layer.dailyMortalityRate = 0.0002`, applied by `settleMortality` (`src/farmbench/engine/livestock-tick-helpers.ts#settleMortality`) | source-verified |
| Head removal | Tick updates `head` and records a death movement; individual animals get dead state | source-verified |
| Depopulation | `src/farmbench/engine/livestock-reportable.ts#depopulationPlan` removes the herd and computes indemnity from removed value | source-verified |
| Deadstock sale | `DEADSTOCK_REJECTION_CODE` -> `DEADSTOCK_NOT_SALEABLE`, shared by `manage_livestock sell` and `animalCareEntries` (`src/farmbench/tools/registry/animal-care.ts#animalCareEntries`) | source-verified |
| Invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` delegates livestock rules to `invariants-livestock.ts` and manure rules to `manure-invariants.ts`; `herd.housingId` is validated to name a housing entry | source-verified |

## Trace

Disease/heat/predation -> extra loss rate -> `settleMortality` -> head decrement + death movement -> batch `birdCount` unchanged -> `layerProductionFactor` clamps `layingHead` to live `herd.head`. Depopulation -> herd removed -> indemnity ledger entry once.

## Findings

### LH-F10 - Batch bird counts are not reconciled with herd head (Medium)

`settleMortality` reduces `herd.head`, but `poultryCycle.batches[*].birdCount` is only changed by placement and (for seeds) registration. `layerProductionFactor` defensively computes `layingHead = min(herd.head, totalBirds)`, so no extra eggs are minted, but the batch rows keep stale bird counts: `poultryFlockObservation`, shell-quality weighting (`eggLotGrade` averages over batch `birdCount`) and molt eligibility read the stale cohort. No invariant compares the sum of batch `birdCount` with `herd.head` (grep of `state/invariants*.ts` shows no poultry rule).

- Fix: decrement batch `birdCount` proportionally on mortality in the herd tick (or in a Night reconciler in `poultry.ts`), and add a poultry invariant asserting `sum(batch.birdCount where phase in rearing/laying) <= herd.head`.
- Positive regression: set 100 hens with a 100-bird batch, force 10% mortality -> batch birdCount drops to 90 and shell weighting uses 90.
- Negative regression: hatchery placement still raises both head and birdCount exactly once.

### LH-F08b (repeat)

Natural HPAI does not itself order a standstill/depopulation (see stage 5).
