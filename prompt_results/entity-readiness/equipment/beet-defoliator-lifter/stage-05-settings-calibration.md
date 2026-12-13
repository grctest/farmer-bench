# Stage 5: Settings and calibration

Verdict: **Functional**.

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Calibration kinds | `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS` (`:47-60`): combine (365), tyres (365), plus others. |
| Purchase stamps | `src/farmbench/tools/registry/machinery.ts#deliveredCalibrationDays` (`:336-353`): a `harvest` machine is stamped `combine`. |
| Overdue | `#calibrationOverdue` (`:304-332`). |
| Consequence gate | `applyCalibrationConsequences` (`machinery-system.ts:1234-1260`): no beet-lifter-specific branch; tyres applies once stamped. |
| Defoliator height / lifter depth / cleaner | No such settings are exposed for this machine; nothing is promised that is not checked. |
| Pre-settlement disclosure | Harvest order view and `harvestExplainView` publish moisture, grade and loss factors before settlement (`observe-views.ts#harvestExplainView`). |
| Tyre pressure | Persisted via `configure_machine`, feeds compaction. |
| Persisted state | `machine.calibrationDays`, `machine.configure`. |
| Observation | `get_machinery_status` `calibrationDays`. |
| Ledger / NAV | Calibration fee via `calibrate_equipment`. |
| Evidence class | source-verified. |

## Assessment

The 365-day combine/tyre intervals are applied only through the generic
capability stamp; no beet-specific calibration is invented, and the absent
defoliator/lifter settings are not advertised. A genuine tolerance breach on
tyres moves state through the published notice path.

## Gaps

None material. The capability-keyed `combine` stamp on a trailed beet set is a
naming artifact (Low at most), not a fake interval.
