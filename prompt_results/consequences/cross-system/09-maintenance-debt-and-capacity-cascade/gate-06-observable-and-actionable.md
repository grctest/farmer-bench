# Gate 06 - Observable and actionable

**Gate goal:** `buildObservation`, machinery status, work-order and debt alerts disclose cause, ids, deadline and the enabling repair action before the loss.

## Trace tuple

| Field | Value |
|---|---|
| Public tool/action and schema | `get_observation`, `get_machinery_status`, `get_action_capacity`, `manage_shop due/status`, `get_upkeep`, `get_work_order_resume`, `get_night_resume_plan` |
| Registration / availability predicate | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`; reads are phase `*` or the owning phase |
| Handler | `src/farmbench/tools/registry/machinery.ts:638-826` (`get_machinery_status`); `src/farmbench/tools/registry/scheduler.ts:194-336` (`get_action_capacity`); `src/farmbench/tools/registry/shop.ts:36-58`; `src/farmbench/tools/registry/finance.ts:992-1034` |
| Engine mutation | none (read-only projections) |
| Scheduler / Night caller | Notices are written by `machinery-system.ts` and `finance-upkeep.ts` during the Night; reads project the resulting state |
| Persisted state | source fields: machine condition/hours/odometer/outOfService/readyTick/partsStatus/repairResumeWorkOrderIds; upkeep `status/debtPoints/materialsCostCents`; work-order `status/pausedReason` |
| Observation / alert | `src/farmbench/engine/observe.ts#buildObservation` -> `projectInfrastructureView` (`observe-views.ts:2778-2899`), `projectAssetWatch` (`observe-views.ts:2544-2669`), `fuel` reserve rows (`observe.ts:266-302`); alerts in `observe-alerts.ts:1668-1712`; deadlines `observe-alerts.ts:1097-1108`; `NOTICE_TOOL_BY_CODE` (`observe-alerts.ts:4406-4469+`); `shopAlerts` (`shop.ts:469-558`) |
| Recovery action | `repair_machine`, `schedule_maintenance`, `manage_shop`, `refuel`, `lay_up_machine`/`unlay_machine`, `activate_work_order`, `get_upkeep` |
| Buyer / disposal gate | n/a |
| Ledger / NAV settlement | n/a (observation); the accrued cents are already posted by the time the notice appears |
| Exact source symbol | `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/observe-alerts.ts#namedDeadlines`; `src/farmbench/engine/observe-views.ts#projectAssetWatch` |
| Evidence class | source-verified |

## Disclosed (source-verified)

| Signal | Cause / ids / deadline / action |
|---|---|
| `SERVICE_DUE` notice | machine id, "100 h / 500 km", "use schedule_maintenance" (`machinery-system.ts:2701-2710`) |
| `MACHINE_GROUNDED` notice | order id, "grounded below 40 condition", `repair_machine` or `schedule_maintenance` (`machinery-system.ts:638-649`) |
| `machine:condition_service:*` alert | machine id, current condition, grounding threshold, severity, `repair_machine` (`observe-alerts.ts:1696-1711`) |
| Cold-start / mud alerts | machine id, risk percent / mud hours, `refuel` or `get_field_status` (`observe-alerts.ts:1668-1695`) |
| `namedDeadlines shop:due_service:<id>` | machine id, `due_service`, enabling `schedule_maintenance` (`observe-alerts.ts:1097-1108`) |
| `get_machinery_status` | per-machine condition, hours, odometer, outOfService, readyTick, partsStatus, repairTimeDays, repairVendor, persisted `repairResumeWorkOrderIds`, lease, lay-up, cold exposure, sale/book quotes (`machinery.ts:691-822`) |
| `assetWatch` machine rows | blocked/degraded/ok, condition, enabling `repair_machine`, paused order ids (`observe-views.ts:2544-2569`) |
| `shopAlerts` | overdue maintenance, ready jobs, replacement-cover quote (`shop.ts:469-558`) |
| `CAPACITY_SHORTFALL` | order id, "no free qualified operator or machine", `hire_contractor` (`scheduler/index.ts:1386-1401`) |

## Not disclosed correctly

1. **Upkeep summary is dead data.** `src/farmbench/engine/observe.ts:160-166` declares `V6UpkeepRow` with `deferred`, `dueCents`, `costCents`, then casts real `UpkeepItem` rows to it at `:231-242`. `UpkeepItem` has none of those fields (it has `status`, `materialsCostCents`, `debtPoints`), so `dueCount` counts every row, `deferredCount` is always 0 and `debtProxyCents` is always 0, even with deferred items.
2. **No per-item upkeep read.** `get_upkeep` (`finance.ts:1018-1032`) returns only aggregate `debtByCategory`/`debtLevels`/`debtVsClean`; item ids and statuses are never listed, yet `complete_upkeep` requires an `itemId`. The `UPKEEP_DEBT_ACCRUAL` notice (`finance-upkeep.ts:146-155`) names cents and points but no item ids and no enabling tool; `UPKEEP_DEBT_ACCRUAL` is absent from `NOTICE_TOOL_BY_CODE`.
3. **Deadline is day-scoped only.** `maintenanceDue` marks an infrastructure item overdue when `asset.dueDay < state.clock.day` (`shop.ts:292-303`), ignoring the year index, and the machine service deadline `shop:due_service` is published with `yearIndex`/`day` equal to today (`observe-alerts.ts:1097-1108`), i.e. it states "due now", not a future deadline.
4. **Overdue machines still read `available: true`** in the observation machine row (`observe-views.ts:2812-2815` only checks laid-up/out-of-service/condition), although the capability gate will refuse them (`machine-capability.ts:246-256`); the `DUE_SERVICE` deadline is the only disclosure.

## Verdict

**PARTIAL.** Machine-level cause, id and enabling repair tool are disclosed well, and the service deadline names `schedule_maintenance`. The upkeep-debt surface is not correctly observable: the always-on summary always reads zero, no read exposes per-item ids, and the accrual notice carries no enabling tool.
