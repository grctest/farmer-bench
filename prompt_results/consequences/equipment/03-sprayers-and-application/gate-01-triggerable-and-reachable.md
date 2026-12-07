# Gate 1 — Triggerable and reachable

| Field | Value |
|---|---|
| Public tool/action | `create_operation_work_order` (spray), `manage_sprayer` actions (`clean`, `rinsate`, `notify`, `inventory`, `register`), `calibrate_equipment {kind:'sprayer'}`, `configure_machine`, `repair_machine` |
| Schema | Spray work order carries `sprayerMachineId`, product, rate, area; tank-mix conflict checked via `[[src/farmbench/engine/application-constraints.ts#firstTankMixConflict]]` in `registry-work-orders.ts:1981`. |
| Availability | Sprayer catalog capabilities `spray`; pull-type needs tractor `required_power_hp` 75. |
| Handler | `[[src/farmbench/engine/crop-operations.ts#applySprayWorkOrder]]` (`crop-operations.ts:1277`). |
| Engine mutation | Spray settlement + `[[src/farmbench/engine/sprayer-hygiene.ts#recordSprayResidue]]` + calibration consequences. |
| Persisted state | hygiene machines/residue/contamination, `calibrationDays.sprayer`, field/crop, machine condition/fuel, product inventory |
| Observation | label refusal code, hygiene alerts, `SPRAYER_UNCALIBRATED`, `FUEL_RESERVE_LOW` |
| Recovery | `manage_sprayer clean`, `disposeRinsate`, recalibrate, repair |
| Buyer gate | residue refusal (`RESIDUE_REFUSAL`, threshold 0.1) |
| Settlement | `[[src/farmbench/engine/ledger.ts#postLedgerEntry]]` |
| Evidence class | source-verified |

Assessment: reachable. Missing calibration, unclean changeover, wrong product mode,
incompatible tank mix, expired stock and wind/buffer violations all have public
paths.
