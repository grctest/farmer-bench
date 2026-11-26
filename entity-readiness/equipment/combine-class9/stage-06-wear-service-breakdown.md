# Stage 6 — Wear, service and breakdown

Verdict: **Partially functional**. Wear, service-hours readout, breakdown odds, the 0.6 cap, `outOfService` readiness and work-order pausing are wired; the 500 km service arm and automatic service triggering are not.

## Evidence matrix

| Claim | Status | Evidence class | Source symbol(s) | Gate |
|---|---|---|---|---|
| `machineHoursUntilService` uses 100 engine-hour interval | Confirmed | source-verified | `engine/machinery.ts:151,156-163`; exposed at `tools/registry/machinery.ts:245-246` | Observable |
| Service at 500 km | **Not implemented** — `MACHINE_SERVICE_DISTANCE_KM` and `machineServiceOverdue` have no callers; odometer is `realism_v1`-only | source-verified | `engine/machinery.ts:338,406-408,1358-1390`; `engine/machinery-system.ts:973-988` | Effective ✗ (CC9-004) |
| `machineMaintenanceCostCents` = 2% of value + 12000¢ | Confirmed | source-verified | `engine/machinery.ts:152-153,166-172` | Effective |
| `breakdownHazard` = min(.25, .01 + .15×conditionFactor×min(1,hours/10)) and caller cap .6 under neglect/cold | Confirmed | source-verified | `engine/machinery.ts:201-211`; `engine/machinery-system.ts:204-217` | Executed |
| Breakdown sets `outOfService`, ready in 2 days (5 if condition <20), pauses bound orders | Confirmed | source-verified | `engine/machinery-system.ts:229-247,262-275`; `engine/machinery.ts:644-653` | Effective |
| `schedule_maintenance` is the actionable recovery | Confirmed | source-verified | `tools/registry/machinery.ts:636-678`; `engine/machinery-system.ts:1139-1235` | Recoverable |
| 35-day replacement lead worsens a breakdown | Confirmed (lead is state-derived from catalog) | source-verified | `engine/machinery.ts:348-365`; `tools/registry/machinery.ts:355,782-810` | Effective |

## Full trace

**Public tool / action + exact schema.** `schedule_maintenance` (`tools/registry/machinery.ts:636-678`, action `schedule_maintenance`, phase `E`) takes `machineId`/`machine_id`; `repair_machine` (Stage 7) is the other recovery. `get_machinery_status` reports `hoursUntilService`, `dueInHours`, `maintenanceScheduled`.

**Registration / availability predicate.** `schedule_maintenance` is one entry in `machineryToolEntries` (`:636-678`); no state predicate. `createMachinerySystem` is in the standard tick system set and invoked by `engine/tick.ts:80` `runTick` (system wiring in `engine/systems.ts`).

**Handler → engine mutation.** `schedule_maintenance` sets `maintenanceScheduled:true` (`:665-669`). `runScheduledMaintenance` runs only at Night (`:301-303`, `:1139-1235`), derives repair/fee cost from full-condition basis (`:1151-1164`), defers with `MAINTENANCE_DEFERRED` if cash is short (`:1165-1188`), otherwise restores condition, sets `lastServiceEngineHours`, clears `outOfService` and posts `repairs`/`cash` once (`:1190-1232`). `completeReadyRepairs` returns breakdown machines to service when `readyTick <= clock.ticks` (`:493-533`).

**Scheduler / Night caller.** Per-tick wear/breakdown pass at `:159-260`; breakdown probability adds neglect uplift (`machineryNeglectUpliftPct`/`machineryNeglectUpliftWithLedger`, `machinery.ts:416-426,1332-1356`) plus `coldRisk` then caps at `.6` (`machinery-system.ts:205-217`). Work orders bound to a broken machine are paused with reason `machine breakdown` (`:262-275`). `applyMachineOdometer` runs at Night but returns unchanged unless `rulesetId === 'realism_v1'` (`:973-988`).

**Persisted state + invariants.** `lastServiceEngineHours` bounded relative to `engineHours` at `invariants-extra.ts:645-658`; `maintenanceScheduled`/`outOfService` type-checked at `:647-650`; `readyTick` non-negative integer at `invariants-foundation.ts:306-307`; `odometerKm` optional seam at `engine/state/land-state.ts:73-77`.

**Observation / alert.** `get_machinery_status` shows `hoursUntilService`, `maintenanceScheduled`, `outOfService`, `readyTick` (`tools/registry/machinery.ts:245-258`). Breakdown recovery alert naming `repair_machine` and `activate_work_order` is documented in `lat.md/tools.md#Agent tools#Dispatcher sessions` and implemented in `engine/observe-alerts.ts#noticeEnablingTool`.

**Ledger / NAV settlement.** Maintenance cost posts `repairs`/`cash` (`machinery-system.ts:1196-1213`); condition restoration recomputes resale (`machinery.ts:286-298`) feeding `scoring.ts:461-462`.

**Exact source symbols.** `engine/machinery.ts:151-172,201-211,338,406-408,416-426,644-653,1332-1390`; `engine/machinery-system.ts:159-260,262-290,301-309,493-533,973-988,1139-1235`; `tools/registry/machinery.ts:636-678`; `engine/state/invariants-extra.ts:645-658`.

**Evidence class.** `source-verified` throughout; `realism_v1` default statement `committed-artifact` (README).

## Gate assessment

Exposed ✓ · Reachable ✓ · Executed ✓ · Effective ✗ for the 500 km arm (CC9-004); hours arm is observable but service is agent-triggered, not automatic · Observable+recoverable ✓ · Settled+durable ✓ · Repeatable ✓.
