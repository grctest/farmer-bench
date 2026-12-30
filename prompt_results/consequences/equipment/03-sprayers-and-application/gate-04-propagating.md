# Gate 4 — Propagating

**Evidence class: source-verified.**

## Spread paths

| Target | Path | Source symbol |
|---|---|---|
| Crops | `weedSeedbank` uplift, `sprayDamage`, `herbicideCarryover`, `plantBackUntil*`, `rei` block, `beneficials` cleared for broad-spectrum insecticide | `crop-operations.ts#applySprayWorkOrderCore` |
| Beneficial insects / pollinators | broad-spectrum insecticide clears `field.beneficials` (released before today) and greenhouse `beneficialReleases`; blooming field without a pollinator notice loses 10 % efficacy (`bloomWithoutNotice`); `bloomSprayHiveRisk` warning; apiary contracts surfaced | `crop-operations.ts`, `tools/work-order-label-checks.ts`, `engine/bees.ts` |
| Neighbours | `applySprayDriftComplaints` iterates `state.neighbours`, only downwind exposed ones, seeded roll, records a complaint (reputation + `spray_drift` violation) | `crop-interventions.ts#applySprayDriftComplaints`, `community.ts#recordDriftComplaint` |
| Stored lots | `storageEfficacyFactor` degrades settled efficacy for stored product; `sprayer-hygiene.ts#inventoryPesticide` records shelf life; `expiredStockOverride` flags the lot | `sprayer-hygiene.ts`, `crop-operations.ts` |
| Workers | `EVENT_REI` block at activation (`SAFETY_BLOCK` unless supervisor override); `reiEntryOutcome` gives fatigue +15, morale −10, 2-day injury; `recordViolation`; operator must hold `sprayer_applicator` + `wps_handler`; `applicator_respirator` PPE gate | `application-constraints.ts#reiOverrideConsequence`, `registry-work-order-activation.ts` |
| Water | `driftSetbackDistanceM` base buffer from label `bufferM` (and `distanceToWaterM` fallback); sensitive neighbour geometry; `waste-system` spill/runoff liability | `weather.ts`, `work-order-planning.ts`, `waste-system.ts` |
| Shared sprayer / tractor / crew | one machine can only bind one active order; `configuredAttachmentId` busy gate; `workerCommittedToSprayDuty` blocks a second spray bind; `repairResumeWorkOrderIds` resumes only paused orders | `scheduler`, `registry-work-order-activation.ts`, `machinery-system.ts#completeReadyRepairs` |
| Contractors | `hire_contractor` service `spray` applies the same label checks, PPE gate, and calls `applySprayWorkOrder` with a synthetic completed order | `tools/registry/machinery/hire-contractor.ts` |
| Liability / waste | `wasteInspectionOutcome` scores missed duties and pollution liability; `spillPenaltyCents`, `spillReportable` | `waste-system.ts` |
| Off-farm spread scope | `infrastructure-assets.ts#OFF_FARM_SPREAD_SCOPE = 'farm_only'` — used to bound drift/spread bookkeeping | `infrastructure-assets.ts` |

## Cross-entity propagation verified in source

- **Unclean changeover**: `recordContamination` writes BOTH `contaminationByField[fieldId]` and `contaminationByMachine[machineId][fieldId]`; `cleanSprayer` only clears the cleaned machine and recomputes `contaminationByField` as the strongest remaining machine — so cleaning sprayer A cannot erase sprayer B's field contamination (verified in `cleanSprayer` and covered by `tests/unit/engine/sprayer-hygiene.test.ts`, not run this pass).
- **Cross-field resistance**: `weedResistanceForOrder` reads another field's `weedResistance` stamp carrying the same `machineId` and computes `crossFieldResistanceUplift(factor, true)` since the last cleanout; a clean machine carries nothing.
- **Spray failure consumes shared capacity**: a breakdown pauses the order (`pausedReason 'machine breakdown'`) and `completeReadyRepairs` resumes exactly the persisted `repairResumeWorkOrderIds`; while paused, the tractor/sprayer cannot take another order.
- **Drift complaint** propagates to neighbour standing through `recordDriftComplaint` and to `state.extendedSystems.compliance.violations`.

## Missing propagation

- `sprayResidueRefusal` never called ⇒ a contaminated field's crop is **not** blocked at any sale/donation/collateral outlet (F-01).
- Boom spill does not propagate: `recordBoomSpill` has no caller, so no field/soil/water spread from an application-time boom spill (F-03).
- `waste-system` spill helpers are not reached from `settleMachineSpills` for machine spills via `chargeWasteDuty`; `settleMachineSpills` instead uses `machineSpillReportable` + its own notice/once-key. `createDairyProductSpill` is invoked to mirror the spill into the waste/pollution stream.

## Outcome

**Met with two propagation gaps** (F-01 residue outlet propagation, F-03 boom spill propagation).
