# Gate 6 — Observable and actionable

## Trace tuple

| Field | Value |
|---|---|
| Public tool/action | `get_machinery_status`, `get_upkeep`, work-order/field status |
| Engine symbols | `[[src/farmbench/engine/machinery-system.ts#publishCalibrationReadinessAdvisories]]`, `[[src/farmbench/engine/machinery.ts#lowFuelReserveObservation]]`, `[[src/farmbench/engine/machinery.ts#machineFireObservation]]`, `[[src/farmbench/engine/machinery.ts#machineSpillObservation]]`, `[[src/farmbench/engine/machinery-system.ts#machineryConditionRepairProjection]]` |
| Persisted state | notices array; status projection rows |
| Enabling tool | Each notice names `repair_machine`, `schedule_maintenance`, `calibrate_equipment`, `get_machinery_status` or `lay_up_machine` where implemented. |
| Evidence class | source-verified |

## Assessment

Mostly passes. Notices exist for service due, grounding, dry tank, low reserve,
frozen ground, structural break, fire, spill (with violation code when
reportable and uncontained), and cold exposure. Fire and spill notices name
`get_machinery_status`; service names `schedule_maintenance`.

Gap (see FB-EQ01-02): for a machine with no `calibrationDays` record at all, the
tick still applies tyre/cultivator-depth fuel uplift but `applyCalibrationConsequences`
skips the matching notice because of the early continue at
`machinery-system.ts:1194-1204`. So cost is raised without the alert.
