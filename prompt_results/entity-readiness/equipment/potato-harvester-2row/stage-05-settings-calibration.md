# Stage 5: Settings and calibration

Verdict: **Functional**.

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Calibration kinds | `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS` (`:47-60`): combine (365 days), tyres (365), plus others. A trailed lifter is not a combine, so no combine stamp is applied. |
| Purchase stamps | `src/farmbench/tools/registry/machinery.ts#deliveredCalibrationDays` (`:336-353`): only plant/spray/harvest capabilities. A `harvest` machine **is** stamped `combine` even when it is a trailed potato lifter, because the mapping keys on the capability, not the kind. |
| Overdue | `#calibrationOverdue` (`:304-332`). |
| Consequence gate | `applyCalibrationConsequences` (`machinery-system.ts:1234-1260`) has no potato-lifter branch; the combine settings branch applies to combine harvest effect, and tyres applies to any stamped machine. |
| Digger depth / web speed / stone separator | No such settings are exposed to the agent for this machine; nothing is promised. |
| Tyre pressure | Persisted via `configure_machine`, feeds compaction. |
| Persisted state | `machine.calibrationDays`, `machine.configure`. |
| Observation | `get_machinery_status` `calibrationDays`. |
| Ledger / NAV | Calibration fee via `calibrate_equipment`. |
| Evidence class | source-verified. |

## Assessment

The 365-day combine and tyre intervals are not invented for this lifter as a
combine setting; the only stamp it receives is the generic `combine` stamp from
the `harvest` capability, which then exposes the tyres check. No digger-depth or
web-speed setting exists to be mis-set, so nothing is silently ignored. A
genuine tolerance breach on the exposed settings (tyres) moves state through the
existing notice path.

## Gaps

None material. The capability-keyed `combine` stamp on a trailed lifter is a
naming artifact (Low at most), not a fake interval.
