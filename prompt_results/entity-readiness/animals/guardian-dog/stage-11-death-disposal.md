# Stage 11 - Death, disposal and disease failure

**Status: Partially functional (source-verified).** Death removes the dog from the working count and the deterrence seam recomputes to zero, disposal is priced, and the deadstock gate refuses a sale. The dog's death is not automatically reflected in `guardianHerdIds` on protected herds, but the reduction function returns zero for a dead dog regardless.

## Evidence matrix

| Claim | Public surface | Source symbol | Persisted state | Observation | Settlement | Evidence |
|---|---|---|---|---|---|---|
| Death removes head/value once | tick | `livestock-tick-helpers.ts#settleMortality`; `livestock-value.ts#removeHeadAndValue` | head, value | status | write-off | source-verified |
| Dead dog stops protecting immediately | predation | `withoutGuardianWalkStamp` on death; `guardianWalkReduction` headFactor 0 | predation stamp | notices | deterrence 0 | source-verified |
| Protected herd's risk recomputed next tick | Night | `advancePredationNight` -> `predationRisk(seed, herd, clock, state)` -> `assignedGuardianReduction` | herd predation | risk band | kill draw | source-verified |
| Disposal is a real cost | care/tools | `care.ts#CARE_TASK_SPECS.dispose` (2,500 c); disposal compounding cap; deadstock rows retired on paid disposal | deadstock | notices | expense | source-verified |
| Dead dog is unsaleable | all outlets | `livestockSaleGate` `DEADSTOCK_NOT_SALEABLE`; `saleGateForHerd` dead checks | individuals | blocked ids | none | source-verified |
| Chore or assignment with a dead dog refused | chores, assign | `performSpeciesChore` head<=0 -> `PRECONDITION_FAILED`; `assignGuardian` `GUARDIAN_NOT_LIVE` | n/a | alert | none | source-verified |
| Invariants at Night | `end_phase` | `tick.ts#runTick` -> `invariants.ts#assertStateInvariants` -> `invariants-livestock.ts#assertLivestock` | validates | throws | n/a | source-verified |

## Trace

Mortality is settled with one proportional write-down. The guardian link is a list of herd ids on the protected herd; a dead dog herd may remain with head 0, but `guardianWalkReduction` multiplies by `headFactor` (0 at zero head), so the protective contribution is zero on the next risk computation. The walk stamp is cleared on death. Disposal of the body is a priced care action that also retires deadstock rows.

## Findings

- **GD-08 (Low):** a dead dog's id remains in the protected herd's persisted `guardianHerdIds` until the agent reassigns; the risk math is correct (0 contribution) but the list is stale and the status can mislead. Fix: prune dead ids in `assignedGuardianReduction` or on the death settlement, and report the pruned ids. Positive: the guardian list no longer names a dead dog. Negative: a live dog stays listed.
