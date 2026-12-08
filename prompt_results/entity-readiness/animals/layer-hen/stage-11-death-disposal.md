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

`settleMortality` reduces `herd.head`, but `poultryCycle.batches[*].birdCount` is only changed by placement and (for seeds) registration. `layerProductionFactor` defensively computes `layingHead = min(herd.head, totalBirds)`, so no extra eggs are minted, but the batch rows keep stale bird counts: shell-quality weighting (`eggLotGrade` and `eggShellQualityMultiplier` average over batch `birdCount`) reads the stale cohort. No invariant compares the sum of batch `birdCount` with `herd.head`.

- Fix: decrement batch `birdCount` proportionally on mortality in the herd tick (or in a Night reconciler in `poultry.ts`), and add a poultry invariant asserting `sum(batch.birdCount where phase in rearing/laying) <= herd.head`.
- Positive regression: set 100 hens with a 100-bird batch, force 10% mortality -> batch birdCount drops to 90 and shell weighting uses 90.
- Negative regression: hatchery placement still raises both head and birdCount exactly once.

Enhancement-pass correction (source-verified): a poultry invariant does exist - `validatePoultryCycle` at `src/farmbench/engine/state/invariants-livestock.ts:249-294` - but it checks bounds, unique ids, phase/kind validity, photoperiod and the broiler age stamp, not `birdCount` against `herd.head`. The stale count is read by `src/farmbench/tools/livestock/registry-livestock.ts:1135-1147` and `registry-livestock-sales.ts:229-249`; `poultryFlockObservation` and molt eligibility select batches by phase, not by count, so the earlier claim that they read the stale cohort was wrong. Improved fix: `withUpdatedBatchCounts` (`src/farmbench/engine/livestock-value.ts:90-134`) already apportions batch counts on every `removeHeadAndValue`; `updateLivestock` calls that helper only to read `valueCents` and discards the returned herd (`src/farmbench/engine/livestock.ts:334-338`). Propagate the returned herd's `poultryCycle`, then extend `validatePoultryCycle` with the head reconciliation.

### LH-F08b (repeat)

Natural HPAI does not itself order a standstill/depopulation (see stage 5). Scope corrected there: the natural disease state already blocks sale and already permits depopulation; the missing piece is the explicit order that stamps the control zone.
