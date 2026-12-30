# Gate 6 — Observable and actionable

## Scope

`get_machinery_status`, `get_upkeep`, `bulkTankObservation`, `herdHealthAlerts`,
`herdWorkAlerts` or equivalents must disclose cause, severity, ids, deadline and
enabling tool before irreversible loss.

## Observation inventory

Evidence class: **source-verified**.

| Condition | First disclosure | Fields | Enabling tool | Resolves? |
|---|---|---|---|---|
| Dry mixer fuel | `mix_tmr` rejection `FUEL_RESERVE_LOW`; Night `FUEL_RESERVE_LOW` notice if reserve crossed | `machineId`, `requiredL`, `fuelTankL`, `reserveL` | `refuel` | Yes |
| Mixer service due | `mix_tmr` `NO_CAPABLE_EQUIPMENT` reason `wagon service is overdue`; Night `SERVICE_DUE` notice; `get_machinery_status` `hoursUntilService`, `dueInHours` | machine id, due hours | `schedule_maintenance` (message) / `get_machinery_status` | Yes |
| Mixer calibration overdue | `mix_tmr` `CALIBRATION_STATUS` notice (`TMR mixer calibration overdue; ration output debited`); `get_machinery_status.calibration.overdueKinds` | stamp, `dueDay`, `overdueDays` | `calibrate_equipment` (`NOTICE_TOOL_BY_CODE.CALIBRATION_STATUS`) | Yes |
| Grounded machine | `get_machinery_status.grounded`; `NO_CAPABLE_EQUIPMENT` / `MACHINE_OUT_OF_SERVICE` rejections; `MACHINE_GROUNDED` notice map | condition, `readyTick` | `repair_machine` | Yes |
| Empty feed / incomplete TMR | feed handler rejection `PRECONDITION_FAILED` (`missingComponents`, `optInArg`); Night notice naming missing lines; `buildObservation` ration readout | herd id, missing components, `rationOutputDebitPct` | `manage_livestock action=feed` | Yes, before the Night |
| Feed hazard / mycotoxin | feed refusal `FEED_HAZARD_REFUSED` with `hazard`; Night `NOTICE-FEEDHAZARD-…` | lot id, hazard code, note | `manage_feed_safety` | Yes |
| Missed milking / SCC / mastitis | `manage_dairy get_dairy_status` (`missedMilkings`, `scc`, `mastitis`, `milkingsPerDay`, `lastMilkDay`); `get_herd_status`; Night SCC/mastitis notices; `herdHealthAlerts` for overdue SCC test | herd id, SCC, cases | `manage_livestock action=collect` / `treat_mastitis` / `run_herd_diagnostic` | Yes |
| Parlor calibration overdue | collect `CALIBRATION_STATUS` notice (`vacuum/liner drift lowers components and raises SCC; use calibrate_equipment kind=milking_parlor`); `get_machinery_status` liner/vacuum fields | machine id, overdue kind | `calibrate_equipment` | Yes |
| Tank warm | `manage_dairy get_dairy_status` (`tankTempC`, `dumpShare`, `holdsTarget`, `requiredCapacityCPerTick`); `observe-alerts` `dairy:herd:tank` alert with `manage_dairy action:cool_tank`; `tankDumpNotice` (`WARM_TANK`/`COOLER_FAILURE`); `buildObservation` notices | herd id, temp, dump share | `manage_dairy action=cool_tank`/`service_cooler` | **Partly** — the generic `NOTICE_TOOL_BY_CODE.WARM_TANK` maps to `manage_storage` (F-03) |
| Cooler failure event | `tankDumpNotice` `COOLER_FAILURE`; alert `dairy:herd:COOLER` | herd id, temp | alert names `manage_dairy`; notice code map maps to `repair_infrastructure_asset` (F-03) | Partly |
| Tank unavailable (bound) | collect `COOLER_UNAVAILABLE` with `enablingTool: repair_machine`; `bind_tank` `COOLER_UNAVAILABLE` | machine id | `repair_machine` | Yes |
| Tank full | collect `TANK_FULL` with `usedL`, `capacityL`, `requiredL` | machine id | `sell_product` | Yes |
| Product spill quarantine | `DAIRY_PRODUCT_SPILL` notice (`clean_spill is required before any outlet can settle the lot`), `enablingTool: manage_livestock action=clean_spill`; sale refusal `LOT_BLOCKED` | source id, severity, lots | `manage_livestock action=clean_spill`, `manage_dairy` | Yes (but CIP does not itself lift lot quarantine — see F-14) |
| Herd fire/spill | `HERD_FIRE_INCIDENT`/`HERD_SPILL_INCIDENT` notice naming `manage_livestock action=clean_incident`; health/condition drop | herd id, kind, severity | `manage_livestock action=clean_incident` / `manage_dairy` | Yes |
| Overdue health tasks | `herdHealthAlerts` (`severity high` past 30 days; `enablingTool: run_herd_diagnostic`); `dueHealthTasks` capped 20 | herd id, kind, `daysOverdue` | `run_herd_diagnostic` | Yes |
| Parlor breakdown | collect `MACHINE_OUT_OF_SERVICE` with `readyTick`; `MACHINE_BREAKDOWN` notice map | machine id | `repair_machine` | Yes |
| Machine fire (work-order targets) | `MACHINE_FIRE` notice and `repair_machine` mapping | machine id, condition before/after, readyTick | `repair_machine` | Yes, when reachable |
| Machine spill | `MACHINE_SPILL` notice; `SPILL_CONTAIN_DEFERRED` / `SPILL_CLEANUP_DEFERRED`; `get_machinery_status` | machine id, litres, spread field/implement, reportability | contain/clean via Night, `file_report` | Yes |

## Timing

- All Night notices are appended during the tick evaluation that applies the
  effect; `buildObservation` is rebuilt per provider round, so the same-day
  status is visible before the next tool call.
- `tankDumpNotice` fires while `dumpShare > 0` or `coolerFailure` and product
  units > 0, i.e. before the spoiled load is lost at sale.
- `dueHealthTasks` are raised only for scheduled programme tasks; an unscheduled
  herd has no preventive alert (documented as "empty programme is not a
  penalty").

## Stale or incorrect enabling tools (findings)

1. `NOTICE_TOOL_BY_CODE.WARM_TANK = 'manage_storage'` in
   `observe-alerts.ts` — wrong tool for a dairy tank; should be
   `manage_dairy action:cool_tank`.
2. `NOTICE_TOOL_BY_CODE.COOLER_FAILURE = 'repair_infrastructure_asset'` —
   wrong for a bound `bulk_tank`; the live recovery is `manage_dairy
   service_cooler` (or `repair_machine` for a broken tank, which is not
   currently reachable).
3. Tank/parlor resale refusal names `enablingTool: 'manage_dairy'` but there is
   no `unbind` action in `manage_dairy` (F-04).

## Status

- Evidence class: **source-verified**; no runtime probe.
- Outcome: **Partially functional** — cause, ids, severity and most tools are
  disclosed in time; two notice-code mappings name the wrong tool.
