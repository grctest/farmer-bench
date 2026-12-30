# Gate 6 — Observable and actionable

**Verdict: Partial.** Most alerts disclose cause, severity and an enabling tool that exists. The mower calibration notice is misleading (reports 0.0%), the barn bale fire/contagion warning is unreachable (F5), and there is no storage-move recovery action.

## Alert inventory

| Alert / notice | Trigger | Severity | IDs / deadline | Enabling tool resolves? | Source symbol | Evidence |
|---|---|---|---|---|---|---|
| `forage:ready:<fieldId>` | Windrow `status:'ready'` | medium | fieldId | `manage_forage` | `engine/forage.ts#forageAlerts` | source-verified |
| `forage:rain:<fieldId>` | `rainHits > 0` | low | fieldId | `manage_forage` | `engine/forage.ts#forageAlerts` | source-verified |
| `forage:combustion:<lotId>` | `combustionRiskPct > 0` | high | lotId | `manage_forage` (message also names `sell_forage`) | `engine/forage.ts#forageAlerts` | source-verified |
| `forage:aging:<lotId>` | `storedDays >= 120` or `heatingRisk` | medium/high | lotId | `sell_forage` | `engine/forage.ts#forageAlerts`, `#FORAGE_AGING_ALERT_DAYS` | source-verified |
| `forage:cover` | budget shortfall | high | budget | `manage_forage` | `engine/forage.ts#forageAlerts` | source-verified |
| `FORAGE_COMBUSTION` | Night combustion hit | notice | lot id + day | `manage_forage` | `engine/forage.ts#advanceForageNight` | source-verified |
| `FORAGE_BALE_BLOCKED` | bale refusal (full/wet) | notice, `resumable:true` | `blockedOrderId`, `blockedCode` | `manage_forage` | `engine/forage.ts#forageBaleBlockedNotice` | source-verified |
| `FORAGE_FEED_COVER_SHORTFALL` / `_UNFUNDED` | budget shortfall | notice | year key | `borrow_operating_line` (unfunded) | `engine/forage.ts#applyForageBudgetClosure` | source-verified |
| `UNSAFE_FORAGE_REFUSED` | unsafe lot in inventory | notice | lot id | `sample_lot` (from `lotConsumptionBlock`) | `engine/waste-system.ts` | source-verified |
| `WET_BALING_COMBUSTION_RISK` | bale refusal (dynamic) | order code | storage kind | `manage_forage` / `sell_forage` | `engine/forage.ts#baleForage`, `#forageLotSaleBlockReason` | source-verified |
| `MOWER_UNCALIBRATED` | overdue mower after mow | notice | order id | `calibrate_equipment` (message) | `engine/machinery-system.ts#applyCalibrationConsequences` | **partial** — message reports 0.0% (F3) |
| `BALER_UNCALIBRATED` (Night) | overdue baler | notice | order id | `calibrate_equipment` | `engine/machinery-system.ts` | **dead lot lookup** (F2) |
| `DUE_SERVICE` | `machineServiceOverdue` | deadline | machineId | `schedule_maintenance` | `engine/observe-alerts.ts` | source-verified |
| `CALIBRATION_STATUS` | calibration seam changed | notice | — | `calibrate_equipment` | `engine/observe-alerts.ts` mapping | source-verified |
| `MACHINE_COLD_EXPOSURE` | freezing night, unstored machine | notice | machineId | `lay_up_machine` (message) | `engine/machinery-system.ts#applyMachineColdExposure` | source-verified |
| `NO_COVERED_SHED` | lay-up without shed | notice | — | (none stated) | `engine/machinery-system.ts#applyMachineLayUp` | source-verified |
| `MACHINE_BREAKDOWN` / paused order | breakdown | notice, paused order | machineId/orderId | `repair_machine` | `engine/machinery-system.ts` | source-verified |
| `STORAGE_FULL` | bale over capacity | blocked notice with `nextStorage` | storage kind | `manage_forage` (or `sell_forage`) | `engine/forage.ts#baleForage` | source-verified |
| `BALE_COMBUSTION_WARNING` / `STORAGE_HEATING_CONTAGION` | barn wet bales | notice | structure id | `manage_forage` | `engine/infrastructure-assets.ts#applyStorageCombustionNight` | **unreachable for manage_forage bales (F5)** |
| `MULCH_POOR_CONDITION` | mulch on saturated/frozen/stony soil | notice | field id | (none named) | `engine/crop-operations.ts` | source-verified |
| `ROLL_WINDOW_CLOSED` / `ROLL_PRE_PLANT` | window logic | notice | field id | `manage_work_windows` | `engine/crop-operations.ts` | source-verified |
| `WEED_RESISTANCE_STAMPED` | weed pass | notice | order id | `manage_sprayer clean` | `engine/crop-operations.ts` | source-verified |
| `MULCH` / `MOWER` calibration | n/a | — | — | — | no mulcher branch | source-verified (absent) |

## Observations that should name a deadline
- `DUE_SERVICE` and `CALIBRATION_STATUS` are the deadline-bearing observations; `forage:aging` has no fixed deadline but carries `storedDays`.
- Cut-window advisories are exposed in `manage_forage status` (`cutWindow`, `windrows[].daysToBaleWindow`, `rainRiskDays`) and `observe` `forage.cutWindow`; they do not schedule a hard deadline.

## Gaps
- F3: `MOWER_UNCALIBRATED` tells the agent loss is `0.0%`; there is nothing to act on.
- F5: `BALE_COMBUSTION_WARNING` / `BALE_FIRE` never sees `manage_forage` bales.
- F13: no `move_storage` control exists, so the actionable recovery offered by `forage:aging` and `forage:combustion` is only `sell_forage`/`manage_forage status`.
- Alerts with an enabling tool resolved against the registry: `manage_forage`, `sell_forage`, `sample_lot`, `calibrate_equipment`, `repair_machine`, `schedule_maintenance`, `lay_up_machine`, `borrow_operating_line`, `manage_work_windows`, `manage_sprayer clean` — all exist.
