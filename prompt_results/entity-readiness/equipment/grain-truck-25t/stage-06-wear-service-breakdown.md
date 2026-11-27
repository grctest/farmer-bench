# Stage 6 — Wear, service and breakdown (`grain_truck_25t`)

Verdict: **Partially functional**. Hours-based service, the exact breakdown formula with neglect/cold uplift capped at 0.6, 2/5-day downtime and pause-bound-work-orders are live; the advertised 500 km service trigger is a dead constant and the default ruleset never records distance.

## Evidence matrix

| Claim | Status | Evidence class | Source symbol(s) | Gate |
|---|---|---|---|---|
| `machineHoursUntilService` triggers at 100 engine-hours | Confirmed | source-verified | `engine/machinery.ts:151-163`; `engine/observe-alerts.ts:717-721` | Executed |
| `machineMaintenanceCostCents` = 2% of basis + 12,000¢ | Confirmed | source-verified | `engine/machinery.ts:152-153,166-172`; `engine/machinery-system.ts:1152-1164` | Effective |
| `breakdownHazard = min(.25, .01+.15×((100-condition)/100)×min(1,hours/10))`; caller adds neglect + cold and caps at `.6` | Confirmed | source-verified | `engine/machinery.ts:201-211`; `engine/machinery-system.ts:204-217` | Executed |
| Loaded breakdown sets `outOfService`, `readyTick` 2 days (5 if condition <20), pauses bound orders | Confirmed | source-verified | `engine/machinery-system.ts:219-290`; `engine/machinery.ts:645-653` | Executed |
| `schedule_maintenance` is the actionable recovery and Night service actually runs | Confirmed | source-verified | `tools/registry/machinery.ts:636-678`; `engine/machinery-system.ts:301-303,1139-1235` | Executed |
| 500 km service interval | **Gap (GT-003)** | source-verified | `engine/machinery.ts:338,405-408`; `engine/machinery-system.ts:973-988` | Effective |

## Full trace

**Public tool / action + exact schema.** `schedule_maintenance` (`tools/registry/machinery.ts:636-678`, domain `machinery`, action `schedule_maintenance`, `phase:'E'`; generated schema admits `machineId`/`machine_id`). `repair_machine` is the downtime recovery path (stage 7). `get_machinery_status` (`machinery.ts:184-305`) reports `hoursUntilService`, `outOfService`, `readyTick`, `partsStatus`. Generated schemas at `tools/registry.ts:243-256`.

**Registration / availability predicate.** Single entries in `machineryToolEntries` (`machinery.ts:180`), provider-visible, duplicate-name asserted at `registry.ts:431-441`; no dedicated phase/state gate for `schedule_maintenance` beyond `'E'`.

**Handler → engine mutation.** `schedule_maintenance` validates the machine, refuses a duplicate booking and stamps `maintenanceScheduled: true` (`:645-675`), reporting `costCents = machineMaintenanceCostCents(machine)`. The Night machinery pass calls `runScheduledMaintenance` (`engine/machinery-system.ts:301-303,1139-1235`): it computes parts from `repairQuoteCents(fullConditionValueCents, appliedGain, false)` plus the fixed fee, defers with `MAINTENANCE_DEFERRED` when cash is short (`:1165-1188`), otherwise restores condition to 100, clears `outOfService`, resets `lastServiceEngineHours` and posts `repairs`/`cash` (`:1190-1232`). Breakdown rolls at `machinery-system.ts:204-248` with `rollBreakdown` (`engine/machinery.ts:224-241`); the 0.6 cap applies only when `inRegime` (`fuelTankL !== undefined || calibrationDays !== undefined`), which the starting truck satisfies because `scenario.ts:365-371` seeds a 300 L tank. Bound orders in `active`/`reserved` are paused with reason `machine breakdown` (`machinery-system.ts:262-275`); `completeReadyRepairs` (`:493-533`) clears `outOfService` once `readyTick <= clock.ticks`.

**Scheduler / Night caller.** `createMachinerySystem` runs after `scheduler` (`tick.ts:26-43`), so progress hours exist before wear/breakdown; Night additionally runs `runScheduledMaintenance`, `applyMachineOdometer` (realism-only) and `applyMachineLayUp`/`applyMachineColdExposure` (`machinery-system.ts:301-314`).

**Persisted state + invariants.** `outOfService`, `readyTick`, `partsStatus`, `workshopJobId`, `expressRequested`, `repairTimeDays`, `repairVendor`, `maintenanceScheduled` validated at `invariants-foundation.ts:265-363`; machine ID uniqueness and resale bounds at `invariants.ts:795-903`. `odometerKm` is declared at `land-state.ts:73-77` but `recordMachineDistanceKm` returns the machine unchanged unless `rulesetId === 'realism_v1'` (`engine/machinery.ts:1375-1390`), and `MACHINE_SERVICE_DISTANCE_KM` has no reader anywhere in `src/`.

**Observation / alert.** `machineHoursUntilService <= 0` raises a service alert (`observe-alerts.ts:717-721`); `MACHINE_BREAKDOWN` notice maps to enabling tool `repair_machine` (`observe-alerts.ts:1495-1550`); `REPAIR_COMPLETED` notice at `machinery-system.ts:517-531`.

**Ledger / NAV settlement.** Scheduled maintenance posts `repairs` debit / `cash` credit (`machinery-system.ts:1196-1213`); `repairMachine` recomputes resale from the stable full-condition basis (`engine/machinery.ts:244-253,286-298`), so a low-condition repair cannot compound NAV; NAV reads the recomputed resale at `scoring.ts:461-462`.

**Exact source symbols.** `engine/machinery.ts:151-172,201-211,224-241,338,405-408,645-653,1375-1390`; `engine/machinery-system.ts:204-290,301-314,493-533,973-988,1139-1235`; `tools/registry/machinery.ts:184-305,636-678`; `engine/observe-alerts.ts:717-721,1495-1550`; `engine/scenario.ts:346-372`; `engine/state/invariants-foundation.ts:265-363`; `engine/state/land-state.ts:73-77`; `engine/tick.ts:26-43`.

**Evidence class.** `source-verified` throughout. No runtime probe.

## Gate assessment

Exposed ✓ · Reachable ✓ · Executed ✓ · Effective ~ (500 km arm dead) · Observable+recoverable ✓ · Settled+durable ✓ · Repeatable ✓.
