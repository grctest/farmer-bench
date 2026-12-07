# Gate 6 — Observable and actionable

| Field | Value |
|---|---|
| Public tool/action | `get_machinery_status`, field status, planting-window output |
| Engine symbols | `PLANTER_UNCALIBRATED` notice; `[[src/farmbench/tools/work-order-planning.ts#outsideCatalogWindowWarning]]`, `[[src/farmbench/tools/work-order-planning.ts#plantingWindowDeadlines]]`, `[[src/farmbench/tools/work-order-planning.ts#plantingFrostStandFails]]` |
| Enabling tool | `calibrate_equipment` named in the planter notice; `configure_machine` for setup |
| Evidence class | source-verified |

Assessment: mostly passes. The planter calibration notice is actionable and
names the resolving tool. Planting-window warning/deadline/frost functions exist.
Not verified: whether a stand-count / emergence alert is published before loss.

Contamination alerting is absent because contamination is not recorded (FB-EQ02-01).
