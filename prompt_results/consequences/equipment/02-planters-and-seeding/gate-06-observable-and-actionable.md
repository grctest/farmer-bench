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

Contamination is now read at establishment (`crop-completion.ts:256`) and an
exit gate exists (`:305`), but no producer stamps a seed lot and no alert is
emitted for it (NEW-01, FB-EQ02-01 invalidated).
