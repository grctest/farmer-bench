# Gate 6 — Observable and actionable

**Verdict: Partially functional (source-verified).** Persistent state is published with
enabling tools and deadlines, but calibration overdue has no pre-harvest observation
alert (F-03) and the rock-trap seam has no enabling action (F-01).

## Required proof

| Field | Evidence (source-verified) |
|---|---|
| Public tool/action and schema | `get_machinery_status` (phase `*`, order 43) publishes per-machine condition, hours/due hours, odometer, `combineSettings`, `calibration.rows` with `overdue`/`overdueDays`/`dueDay`, tank/fuel, `readyTick`, `partsStatus`, `spareParts`, cold state, lease expiry, resale/sale quote. `get_field_status`, `get_storage_status`, `get_work_orders`, `get_notices`, `get_action_capacity`, `get_nav_breakdown`. |
| Handler | `machineryToolEntries` (`get_machinery_status`); `observabilityToolEntries`; `observe.ts#buildObservation`. |
| Engine mutation | Observation builders are read-only; alerts read persisted state from `observe-alerts.ts#environmentalReadinessAlerts` and `domainObservationAlerts`. |
| Scheduler / Night caller | `createSchedulerSystem` emits `MACHINE_OUT_OF_SERVICE` / `GRAIN_TANK_FULL` pauses and notices; `createMachinerySystem` adds `MACHINE_BREAKDOWN`, `MACHINE_GROUNDED`, `MACHINE_FIRE`, `COMBINE_SETTINGS_LOSS`, `COMBINE_UNCALIBRATED`, `TYRES_UNCALIBRATED` notices; `advanceIncidentsNight` adds fire cleanup notices with `borrow_operating_line`. |
| Persisted state | Alerts are rebuilt from persisted machine/field/lot state each round; notice ids are stable and deduplicated. |
| Observation / alert | `environmentalReadinessAlerts`: cold-start >=25% (`refuel`), laid-up (`unlay_machine`), mud >=2h (`get_field_status`), condition < ground+30 (`repair_machine`), lodging >=30% (`get_field_status`), stone over crop ceiling (`stone_pick`), dominant weed. `domainObservationAlerts` includes `WET_HOLDING_LIMIT`, `SILO_HEATING`, `storage:aeration:<lot>` (`manage_storage`). |
| Recovery action | Every alert names a registered `enablingTool` validated by `enabling-tool-integrity` (`noticeEnablingTool`); e.g. `calibrate_equipment`, `repair_machine`, `unload_grain`, `lay_up_machine`, `refuel`, `manage_storage`. |
| Buyer / disposal gate | `get_elevator_matrix` / `get_quotes` / spot quote read the same persisted lot quality; `get_machinery_status.saleQuoteCents` publishes the same quote `sell_machine` uses. |
| Ledger / NAV settlement | `get_nav_breakdown` reconciles the machinery bucket to `computeNav`; `get_upcoming_obligations` exposes repair/payable wall. |
| Exact source symbol(s) | `src/farmbench/tools/registry/machinery.ts#get_machinery_status`; `src/farmbench/engine/observe-alerts.ts#environmentalReadinessAlerts`, `#noticeEnablingTool`, `#noticeSeverity`; `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` (notices). |
| Evidence class | `source-verified`. |

## Gaps

1. **F-03 (Medium): no pre-harvest calibration alert.** `environmentalReadinessAlerts`
   has no calibration branch, and `get_machinery_status.calibration.overdueKinds` is only
   visible if the agent calls the status tool. The first `COMBINE_UNCALIBRATED` notice is added by
   `applyCombineLoss` during the same Night that the loss is applied, so it is a post-loss
   diagnostic, not a pre-loss warning. The same applies to `TYRES_UNCALIBRATED`.
2. **F-01 (High): rock-trap inspection has no actionable enabling tool.** The
   field stone alert names `stone_pick` (a valid partial recovery), but there is no
   tool to inspect/engage the rock trap, so an agent cannot act on the trap seam.
3. Labels are adequate: harvested lots expose `harvestReport` (`rotorLossPct`,
   `crackedGrainPct`, `dockageCentsPerBu`, `stoneLoad`, `rockIngestionDowntimeDays`)
   through `get_field_status`/lot views (`observe-views.ts`).
