# Gate 2 — Immediate and stateful

**Evidence class: source-verified.** No runtime probe was run.

## First persisted mutation per trigger

| Trigger | First mutation (state seam) | File / symbol |
|---|---|---|
| Spray booking | `state.workOrders` new order with `effectData.kind: 'spray_field'` incl. `sprayerMachineId`, `growthStageAtApplication`, optional ticket (overapply stamped later at Night) | `tools/registry-work-orders.ts#createSprayWorkOrder` |
| Label violation at booking | `state.extendedSystems.compliance.violations` appended via `recordViolation` | `tools/work-order-label-checks.ts#applySprayLabelChecks` → `engine/compliance.ts#recordViolation` |
| Unclean changeover (override) | `state.extendedSystems.sprayerHygiene.contaminationByField[fieldId]` and `contaminationByMachine[machineId][fieldId]` (seeded 45 %, capped 0.2) | `engine/sprayer-hygiene.ts#recordContamination` via `engine/crop-operations.ts#applySprayWorkOrder` |
| Spray completion | `state.fields[i]` → `sprayApplications`, `sprayRateYearIndex`, `sprayRateByProduct`, `herbicideCarryover`, `plantBackUntil*`, `rei.untilTick/untilDay`, optional `sprayDamage`, `weedSeedbank`, `beneficials`; `state.inventory` product litres reduced; ledger `crop_protection` debit / `inventory` credit (+ payable on over-application shortfall); `state.ledger` | `engine/crop-operations.ts#applySprayWorkOrderCore` |
| Residue stamping | `state.extendedSystems.sprayerHygiene.machines[...]` `residueProductId`/`residueMode`/`loggedYearIndex`/`loggedDay` (auto-registers the sprayer on first use) | `engine/sprayer-hygiene.ts#recordSprayResidue` |
| Calibration over-apply | Night: `state.workOrders[i].effectData.overapplyPct/overlapPct` stamped; ledger `crop_protection`/`cash` waste posting once per order-day; notice `SPRAYER_UNCALIBRATED` | `engine/machinery-system.ts#applyCalibrationConsequences` |
| Drift complaint | `state.neighbours[...]` standing via `recordDriftComplaint`, notice `SPRAY_DRIFT_COMPLAINT` | `engine/crop-interventions.ts#applySprayDriftComplaints` |
| Calibration routine | `machine.calibrationDays[kind]` stamp + worker hours/owner-day accrual | `tools/registry/machinery-logistics.ts#calibrateToolEntry` |
| Cleanout | `machine.residueProductId` removed, `contaminationByMachine[machineId]` reset, ledger `crop_protection` 4000c debit | `engine/sprayer-hygiene.ts#cleanSprayer` |
| Rinsate | `state.extendedSystems.sprayerHygiene.rinsate` record appended; legal disposal clears residue, illegal leaves it; detection roll 25 % adds 25000c fine | `engine/sprayer-hygiene.ts#disposeRinsate` |
| Lay-up | `machine.laidUp`, `layUpYearIndex`, `layUpThroughYearIndex`, `sprayerLayUp{tankDrained,chemicalSegregated}`, boom residue drained; ledger `repairs` debit | `tools/registry/machinery-logistics.ts#layUpToolEntry` → `#drainSprayerForLayUp` |
| Breakdown | `machine.outOfService=true`, `readyTick`, `partsStatus`, `workshopJobId`, condition loss; optional `machine.spill` | `engine/machinery-system.ts#createMachinerySystem` |
| Fire | `machine.condition` write-down (25 pts medium), `outOfService`, `lastFireEventId`, ledger `losses`/`cash` once | `engine/machinery.ts#applyMachineFireDamage`; `engine/machinery-system.ts#settleMachineFireLoss` |
| Spill | `machine.spill` three-state record; Night `spill-contain:<machineId>:<onsetTick>` and `spill-cleanup:` once-keyed `losses`/`cash` postings | `engine/machinery.ts#recordMachineSpill`; `engine/machinery-system.ts#settleMachineSpills` |
| Cold exposure | `machine.condition` loss, `coldExposureCount`, `coldStartRiskPct`, notice `MACHINE_COLD_EXPOSURE` | `engine/machinery-system.ts` night cold-exposure pass |
| Expired stock override | violation recorded (`spray_label`) + notice `EXPIRED_STOCK_APPLIED` at completion | `engine/crop-operations.ts#applySprayWorkOrderCore` |

## Persistence checks (from source)

- `state.fields[i].rei` persists across phases/ticks and blocks re-entry until `reiUntilTick` (`engine/application-constraints.ts#reiEntryBlocked`).
- `plantBackUntilDay/Year` and `herbicideCarryover` stay on the field and gate later planting (`plantBackMet` via `work-order-label-checks.ts`).
- `state.extendedSystems.sprayerHygiene` is an optional seam; residue/contamination survive tick boundaries until `cleanSprayer`/`disposeRinsate(legal)`/`drainSprayerForLayUp`/`lay_up_machine`.
- `state.extendedSystems.compliance.violations` persist and feed the Night inspection lottery.
- Machine `condition`/`engineHours`/`resaleValueCents` recompute from `fullConditionValueCents` via `withRecomputedResale`, so write-downs show in NAV.

## Negative-state checks

- Refusals (`LABEL_VIOLATION`, `UNCLEANED_CHANGEOVER`, `INSUFFICIENT_FUNDS`, `SPRAYER_SETUP_OUT_OF_BOUNDS`, `TANK_MIX_INCOMPATIBLE`) return the **unmodified** `state` in every handler branch inspected.
- `cleanSprayer` on an already-clean machine returns `alreadyClean: true` at zero cost (no ledger posting).
- `disposeRinsate` on a replayed same-day machine returns `ALREADY_CONTAINED` (no double charge).

## Outcome

**Met** for the implemented triggers. Immediate stateful mutation is real (work order, field stamps, hygiene seam, ledger, machine condition). Two exported seams (`sprayResidueRefusal`, boom-spill) never mutate anything because no caller invokes them.
