# Gate 2 — Immediate and stateful

**Gate verdict: PASS for spray settlement state; FAIL for boom/machine spill (no writer).**

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool / action | `spray_field`, `manage_sprayer register/clean/rinsate/notify/inventory`, `configure_machine`, `calibrate_equipment`, `repair_machine`, `lay_up_machine` |
| Registration / availability | [[src/farmbench/tools/registry/field-work.ts]], [[src/farmbench/tools/registry/sprayer-hygiene.ts#sprayerHygieneToolEntries]], [[src/farmbench/tools/registry/machinery.ts#machineryToolEntries]] |
| Handler | [[src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder]] |
| Engine mutation | [[src/farmbench/engine/crop-operations.ts#applySprayWorkOrder]] (core field/label/drift settlement + residue write) |
| Scheduler/Night caller | [[src/farmbench/engine/scheduler/index.ts#createSchedulerSystem]] completion hook; [[src/farmbench/engine/machinery-system.ts#createMachinerySystem]] wear/fuel/calibration |
| Persisted state | `FieldState.rei`, `plantBack*`, `herbicideCarryover`, `sprayDamage`, `weedSeedbank`, `sprayApplications`, `sprayRateByProduct`; `WorkOrderState.effectData.overapplyPct/overlapPct`; `extendedSystems.sprayerHygiene.residue`, `contaminationByField`, `contaminationByMachine`, `rinsate`, `notices`, `storage`; machine `calibrationDays`, `condition`, `fuelTankL`; product inventory |
| Observation / alert | `SPRAYER_UNCALIBRATED`, `SPRAY_DRIFT_COMPLAINT`, `SPRAY_STOP_BREACH`, `EXPIRED_STOCK_APPLIED`, `sprayerHygieneAlerts`, label refusal codes |
| Recovery action | `manage_sprayer clean`, `rinsate`, `calibrate_equipment`, `repair_machine`, `lay_up_machine` |
| Buyer / disposal gate | [[src/farmbench/engine/machinery.ts#machineSaleQuoteCents]]; crop grade discounts |
| Ledger / NAV | `crop_protection`/cash for product, cleanout, rinsate, storage; work-order fuel/wear; fines on illegal rinsate |
| Evidence class | source-verified |

## First persisted mutation

A completed spray writes the field's REI window, plant-back stamps, herbicide
carryover, spray damage, weed seedbank, application counters and per-product
rates; for a registered machine it overwrites the sprayer residue record to the
applied product/mode. An unclean override may add a bounded contamination debit
to the field and the machine.

## Failures

- No public action creates a boom-spill record or `MachineState.spill`.
- No outlet reads the persisted residue refusal.
