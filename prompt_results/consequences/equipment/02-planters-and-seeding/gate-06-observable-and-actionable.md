# Gate 6 - Observable and actionable

| Trace field | Evidence |
|---|---|
| Public tool/action | `get_machinery_status`, `get_field_status`, `get_observation`, `get_action_capacity` |
| Handler | observe/machinery projections |
| Observation/alert | `PLANTER_UNCALIBRATED` (message names `calibrate_equipment {kind:'planter'}`), planting-window `DeadlineObservation` with `enablingTool: 'plant_field'`, `SEED_INVENTORY_SHORTAGE` with `enablingTool: order_input`, canola crust alert with a clamped run-day deadline, `SERVICE_DUE`, `FUEL_RESERVE_LOW`. |
| Recovery action | named in each notice. |
| Buyer/disposal gate | n/a |
| Ledger/NAV | read-only |
| Exact source Symbol | `machinery-system.ts#applyCalibrationConsequences`; `input-market.ts#inputMarketObservation`; `work-order-planning.ts#plantingWindowDeadlines` |
| Evidence class | source-verified |

**Verdict: PASS.** Cause, severity, field/asset ids and enabling tool are disclosed
before the irreversible stand loss.
