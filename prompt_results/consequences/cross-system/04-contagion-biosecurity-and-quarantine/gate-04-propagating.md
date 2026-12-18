# Gate 04 - Propagating

**Verdict: Partial** (source-verified)

Spread reaches pens, cohorts, neighbouring herds, lots and processors through persisted ids. Two propagation paths leak: the farm-level material episode does not follow a replaced herd (F-04-05), and a passing honey lot can clear another colony's residue flag (F-04-08).

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `manage_livestock action=feed` (contaminated lot), `action=movement` (`unreported`), `report_disease`; `buy_livestock` (`replacesHerdId`); `manage_bees action=treat`; `send_to_processing` |
| Registration and availability predicate | Livestock domain; apiary domain for bees; processor tools gated by `LIVESTOCK_ONLY_TOOLS` |
| Handler | `feedLivestock`; `movementFollowup`; `reportDiseaseFollowup`; `buyLivestock`; `manageBeesTreat`; `src/farmbench/tools/registry/markets.ts` `send_to_processing` |
| Engine mutation | `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` + `#neighbourIntroductionMultiplier`; `src/farmbench/engine/livestock-cohorts.ts#advanceAnimalsSeir`; `src/farmbench/engine/livestock-movements.ts#transferMaterialVectorExposure`, `#appendMaterialVectorEpisode`, `#migrateHerdHealthStamps`; `src/farmbench/engine/livestock-processing.ts#withProcessorSlotBooking` |
| Scheduler/Night caller | `advanceHerdForTick` -> `neighbourIntroductionMultiplier` folded into `introductionMultiplier`; `advanceHerdDetail` for pen SEIR; `settleDueProcessing` in `src/farmbench/engine/market-system.ts` |
| Persisted state | `HerdState.disease` per herd; `HerdState.individuals[].healthStatus` and `cohortId`; `FarmState.healthEpisodes`; `processorSlotLedger`; `HerdState.materialVectorEpisodeIds`; apiary `chemicalResidueViolation` |
| Observation/alert | `HERD_INFECTION`; `HERD_PREVALENCE`; `EVASION_SPREAD`; `MATERIAL_VECTOR_EXPOSURE`; processor queue readout |
| Recovery action | Isolation (`quarantine_herd`), treat, vet, depopulate, dispose; processor next slot |
| Buyer/disposal gate | `livestockSaleGate` per herd, processor acceptance, `apiarySaleBlocked` |
| Ledger/NAV settlement | Livestock value write-down and processor receivables; no cash for neighbour pressure |
| Exact source symbol | `src/farmbench/engine/livestock-cohorts.ts#advanceAnimalsSeir`; `src/farmbench/engine/livestock-disease.ts#neighbourIntroductionMultiplier` |
| Evidence class | source-verified |

## Proof

- **Pen isolation passes**: `advanceAnimalsSeir` computes exposure from `penPressure[animal.cohortId]` only (fallback `'*'`), with animals sorted by id and draws addressed by herd/head index. A clean pen has pressure 0. No worker count enters the draw.
- **Herd rollup passes**: `penSeirPrevalencePct` rolls affected pens into `perHeadPrevalencePct`; mortality is capped once and settled once through `settleMortality`; book value is written down once through `settleHerdBookValue`.
- **Neighbour pressure passes**: every other herd with positive disease severity contributes `severity x proximity x 0.25`, proximity 1 on shared premises and 0.5 otherwise, floored at 1 and capped at `NEIGHBOUR_PRESSURE_CAP` 1.5. It is seed-gated and deterministic.
- **Evasion contact passes**: an unreported avian move physically exposes a contacted flock at the destination premises through a persisted disease write and an `EVASION_SPREAD` notice.
- **Lot/processor propagation passes at the gate**: head removal goes through `removeHeadAndValue` and the slot ledger before value is posted.
- **Replacement leak fails**: `migrateHerdHealthStamps` does not re-key `healthEpisodes`, and the old herd is not removed, so the replacement is outside the episode. Fresh markers block only 14 days.
- **Apiary leak fails**: `clearApiaryResidueViolation` matches any passing honey lot rather than the colony's own lot.

## Gate-specific regressions

- Positive: two pens, one infected -> only the infected pen's animals change health status; clean pen hash unchanged.
- Negative: replace a herd with a confirmed episode -> replacement still refused (must fail closed).
