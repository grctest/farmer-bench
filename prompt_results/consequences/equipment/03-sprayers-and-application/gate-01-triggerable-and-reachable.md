# Gate 1 - Triggerable and reachable

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `spray_field` (`field-work.ts`, order 15), `create_spray_work_order`, `activate_work_order`, `configure_machine`, `calibrate_equipment`, `manage_sprayer` (register/clean/rinsate/notify/inventory/status), `refuel`, `repair_machine`, `lay_up_machine` |
| Registration/availability predicate | machinery/field_work domains; `scheduler/machine-capability.ts#machineCapabilityVerdict` requires the bound sprayer's `spray` capability, service, delivery, fuel, crop scope |
| Handler | `registry-work-orders.ts#createSprayWorkOrder`; `registry/sprayer-hygiene.ts#sprayerHygieneToolEntries`; `machinery-logistics.ts#calibrateToolEntry` |
| Engine mutation | `crop-operations.ts#applySprayWorkOrder`; `sprayer-hygiene.ts#recordSprayResidue`, `#recordContamination`, `#cleanSprayer`, `#disposeRinsate`; `application-constraints.ts#checkApplicationLabel` |
| Scheduler/Night caller | `scheduler/index.ts#createSchedulerSystem`; `machinery-system.ts#applyCalibrationConsequences` |
| Persisted state | `extendedSystems.sprayerHygiene` (machines, rinsate, notices, storage, boomSpills, contaminationByField/ByMachine), field spray history/resistance, residue stamps, crop damage |
| Observation/alert | `sprayerHygieneAlerts`, label refusals, drift complaint notices, `SPRAYER_UNCALIBRATED`, `FUEL_GELLING_RISK` |
| Recovery action | `manage_sprayer clean`, legal rinsate disposal, recalibration, repair |
| Buyer/disposal gate | `sprayResidueRefusal` shared by every outlet |
| Ledger/NAV settlement | cleanout/rinstate/fine postings, work-order product cost |
| Exact source symbol | `sprayer-hygiene.ts#changeoverReason`; `application-constraints.ts#checkApplicationLabel` |
| Evidence class | source-verified |

**Verdict: PASS.** Both sprayers reach the same seams; the pull-type burns through its tractor.
