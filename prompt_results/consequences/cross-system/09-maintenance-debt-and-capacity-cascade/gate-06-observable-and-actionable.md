# Gate 6 — Observable and actionable

## Required proof

`buildObservation`, machinery status, work-order and debt alerts disclose cause, ids, deadline and enabling repair before loss.

## Trace tuple — earliest actionable observation

| Failure state | First observation / notice | Payload (cause, ids, deadline, enabling) | Enabling tool resolves? | Source symbol | Evidence class |
|---|---|---|---|---|---|
| Service approaching / overdue | `SERVICE_DUE` notice; `get_machinery_status.hoursUntilService` / `dueInKm`; `manage_shop action=due` | machineId, 100 h / 500 km clock, `enablingTool: 'schedule_maintenance'` (message names the tool) | `schedule_maintenance` registered (`phase: 'E'`) and resolves when due | `machinery-system.ts#runScheduledMaintenance`; `observe-alerts.ts#NOTICE_TOOL_BY_CODE` | source-verified |
| Machine grounded (<40) | `MACHINE_GROUNDED` notice; `get_machinery_status.grounded`; `AssetWatch` `serviceState: 'blocked'` with `enablingTool: 'repair_machine'` | orderId/machineId, condition, 40-threshold message, repair action | `repair_machine` registered and accepted | `machinery-system.ts` notice block; `observe-views.ts#projectAssetWatch`; `observe-alerts.ts` map | source-verified |
| Breakdown | `MACHINE_BREAKDOWN`; pause alert names `repair_machine` and `activate_work_order`; `AssetWatch` `serviceState: 'blocked'` | machineId, orderId, pause reason, readyTick, partsStatus, `repairTimeDays` | `repair_machine` | `machinery-system.ts`; `observe-views.ts` pause alert; `observe-alerts.ts` | source-verified |
| Dry tank / low reserve | `FUEL_RESERVE_LOW` notice; `get_machinery_status.usableFuelL`/`lowFuelReserve` | 5 L reserve floor, machineId, `enablingTool: 'refuel'` | `refuel` resolves | `machinery-system.ts#applyFuelReserveNotices`; `machinery.ts#lowFuelReserveObservation` | source-verified |
| Cold exposure | `MACHINE_COLD_EXPOSURE` notice; `get_machinery_status.coldStartRiskPct`, `freezing`, `coldExposureApplicable` | condition loss, temperature, `enablingTool: 'lay_up_machine'` | `lay_up_machine` resolves (needs shed/cost) | `machinery-system.ts#applyMachineColdExposure` | source-verified |
| Repair quote / downtime | `repair_machine` with `dry_run: true` returns the quote and `repairQuote`; `get_machinery_status.saleQuoteCents` | `conditionGainApplied`, `totalCents`, `days`, `vendor`, `valueGainCents`, `netNavCents` (computed before charge) | dry_run preview is wrapped for all tools (`withDryRunEntries`) and `machinery` is in `DRY_RUN_DOMAINS` | `tools/dry-run.ts#withDryRun`; `registry.ts#toolAcceptsDryRun`; `machinery-repair.ts` | source-verified |
| Repair in progress | `get_machinery_status.readyTick`, `repairResumeWorkOrderIds`; `shop:ready` alert | machineId, readyTick, jobId | `manage_shop action=complete` / auto `completeReadyRepairs` | `shop.ts#shopAlerts`; `machinery-repair.ts` | source-verified |
| Deferred upkeep accrual | `UPKEEP_DEBT_ACCRUAL` notice; `get_upkeep`; `v6.upkeep` | debt point totals, `accrualCentsYtd`, `accrualCapCents`, `nextAccrualCents`, `debtByCategory` | `get_upkeep` read; `complete_upkeep` clears | `finance-upkeep.ts#applyUpkeepDeferredAccrual`; `observe.ts#v6ObservationViews` | source-verified |
| Deferred service (cash short) | `MAINTENANCE_DEFERRED` notice | machineId, message "cash was insufficient" | **No enablingTool** (F5) and not in `NOTICE_TOOL_BY_CODE` | `machinery-system.ts#runScheduledMaintenance` | source-verified |
| Upkeep ledger observation fields | `v6.upkeep.deferredCount` / `dueCount` / `debtProxyCents` | **Wrong**: cast reads `item.deferred` boolean, but `UpkeepItem` carries `status: 'deferred'|'due'|'done'`; `deferredCount` always 0, `dueCount` = itemCount, `debtProxyCents` always 0 (F4) | `deferredItems[]` and `debtPoints` are correct | `observe.ts#v6ObservationViews` | source-verified |

## Delays / gaps in disclosure

- `UPKEEP_DEBT_ACCRUAL` (emitted by both accrual helpers) has no `enablingTool` and is missing from `NOTICE_TOOL_BY_CODE` (F5). The agent sees the notice text but not a tool reference.
- `MAINTENANCE_DEFERRED` similarly has no enabling tool reference (F5).
- `v6.upkeep` mis-reports `deferredCount`, `dueCount` and `debtProxyCents` (F4) though `deferredItems` and `debtPoints` are accurate.
- `get_machinery_status` discloses the sale quote but **not** the repair quote; an agent must use `dry_run: true` on `repair_machine` (or call it) to price repair vs replace. That path is registered and works, so this is a discoverability note, not a hard gap.
- `assetDebtHaircutPct` is published in `v6.upkeep` as advisory (`settlementInput` not set) but never reduces resale or NAV; the prompt requires reporting this as a gap.

## Verdict

**Partially functional.** Earliest actionable observation exists for service, grounding, breakdown, dry tank, cold exposure and repair; debt accrual and deferred-maintenance notices lose their enabling tool, and the upkeep observation counts are wrong.

- Evidence class: source-verified (no runtime probe).
