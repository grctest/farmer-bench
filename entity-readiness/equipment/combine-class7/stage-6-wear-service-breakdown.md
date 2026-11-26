# Stage 6 — Wear, service and breakdown

**Stage verdict:** Functional. All evidence `source-verified`; runtime `not re-probed`. Seed 7 / `standard` / canonical opening / 365-day horizon.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| Service at 100 engine-hours (500 km tracked by realism odometer) | `engine/machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS:151`, `#machineHoursUntilService:156-163`, `#MACHINE_SERVICE_DISTANCE_KM:338`, `#machineServiceOverdue:405-408`; `engine/machinery-system.ts#applyMachineOdometer:973-988` (realism_v1 only) | `source-verified` | Effective | Pass — standard uses hours; km element is realism_v1-only and documented as such |
| `machineMaintenanceCostCents` = 2% of value + 12,000¢ | `engine/machinery.ts#machineMaintenanceCostCents:166-172` (`PROVISIONAL_SERVICE_PARTS_RATE=0.02` `:152`, `PROVISIONAL_SERVICE_FEE_CENTS=12_000` `:153`); basis `purchaseCostCents ?? resaleValueCents` `:167` | `source-verified` | Effective | Pass |
| `breakdownHazard = min(.25, .01 + .15 × ((100−condition)/100) × min(1,hours/10))`, capped at .6 under neglect/cold | `engine/machinery.ts#breakdownHazard:201-211`; `engine/machinery-system.ts:204-217` adds `machineryNeglectUpliftPct`/ledger variant + `coldRisk`, then `Math.min(0.6, probability)` `:216` | `source-verified` | Effective | Pass |
| Breakdown sets `outOfService`, readiness 2 days (5 if condition <20), pauses bound work orders | `engine/machinery-system.ts:228-248` (`outOfService:true`, `readyTick: readyTickAfterDays(ticks, condition<20?5:2)`); `pauseWorkOrder` `:262-290`; `engine/machinery.ts#readyTickAfterDays:645-653` | `source-verified` | Executed / Effective | Pass |
| `schedule_maintenance` is the actionable recovery | `tools/registry/machinery.ts#schedule_maintenance:636-678`; Night `runScheduledMaintenance` (`machinery-system.ts:1138-1235`) restores condition to 100, resets `outOfService`, clears `maintenanceScheduled`; `MAINTENANCE_DEFERRED` on insufficient cash `:1175-1187` | `source-verified` | Observable / Recoverable | Pass |
| `repair_machine` also clears out-of-service after downtime | `tools/registry/machinery-repair.ts:217-235` sets `outOfService:true` + `readyTick`; `completeReadyRepairs` (`machinery-system.ts:492-533`) returns to service with `REPAIR_COMPLETED` notice | `source-verified` | Recoverable | Pass |
| Observation surfaces breakdown recovery | `engine/observe.ts:24` and `lat.md/tools.md:24` document `paused_operator`/`machine breakdown` alert naming `repair_machine` + `activate_work_order`; `get_machinery_status` reports `outOfService`, `readyTick`, `partsStatus` (`tools/registry/machinery.ts:244,256-258`) | `committed-artifact` for the prose; `source-verified` for the status fields | Observable | Pass |

## Full end-to-end trace

- **Public tool / exact schema:** `schedule_maintenance` (`action: schedule_maintenance`, `phase: E`, generated closed schema with `machineId`/`machine_id`); `repair_machine` (stage 7); `get_machinery_status` (`phase: '*'`).
- **Registration / availability predicate:** `schedule_maintenance` in `machineryToolEntries:636-678`, one entry; no `available`/`prerequisite`; uniqueness at `tools/registry.ts:432-441`; provider-visible at `:520-522`.
- **Handler:** `schedule_maintenance.invoke` checks `UNKNOWN_MACHINE`/`MAINTENANCE_ALREADY_SCHEDULED`, stamps `maintenanceScheduled: true`, returns `machineMaintenanceCostCents(machine)` as the quoted cost.
- **Engine mutation:** `applyMachineWear` updates condition/hours; `rollBreakdown` (`machinery.ts:224-241`) gates failure; `pauseWorkOrder` changes order status to `paused_operator`; `completeReadyRepairs` and `runScheduledMaintenance` are Night mutations.
- **Scheduler / Night caller:** `createMachinerySystem.run` computes wear and probability each tick (`machinery-system.ts:204-260`); Night runs `runScheduledMaintenance:301-303` and `completeReadyRepairs:155`.
- **Persisted state + invariants:** `machine.condition`, `engineHours`, `lastServiceEngineHours`, `outOfService`, `readyTick`, `maintenanceScheduled`; `assertConditions` (`invariants-extra.ts:644-669`) checks `lastServiceEngineHours ≤ engineHours` and condition bounds.
- **Observation / alert:** status fields above; `NOTICE-REPAIR-COMPLETED`, `NOTICE-MAINTENANCE_COMPLETED`, `NOTICE-MAINTENANCE_DEFERRED`.
- **Ledger / NAV settlement:** scheduled maintenance posts `repairs` debit / `cash` credit once (`machinery-system.ts:1196-1213`); cost recomputed via `applyEffects`.
- **Callers / rollback / duplicates / units:** `breakdownHazard` has one live caller; `machineHoursUntilService`/`machineMaintenanceCostCents` have status/handler/Night callers; rejection paths return unchanged state; hours are finite numbers bounded by schema/invariants; source-only runtime rollback not probed.

## Finding references

- `CC7-011` — breakdown wear branch hardcodes warm/cold factor (Low; stage 3).
- `CC7-005` — acquisition-basis NAV caveat affects the maintenance cost basis for a used unit (Medium; stage 1).
