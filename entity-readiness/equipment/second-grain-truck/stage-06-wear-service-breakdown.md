# Stage 6 — Wear, service and breakdown

This stage asks whether the second unit has its own 100-hour / 500-km service clocks, wear, breakdown and recovery, and whether a breakdown pauses only its bound work while the first truck keeps running.

## Evidence matrix

| Claim | Evidence class | Source symbol | Gate | Verdict |
|---|---|---|---|---|
| `machineHoursUntilService = max(0, 100 − (engineHours − lastServiceEngineHours))` | source-verified | `engine/machinery.ts:150-163` | Effective | Pass |
| Service trigger via `schedule_maintenance` at Night, per machine, restores condition to 100 and resets `lastServiceEngineHours` | source-verified | `tools/registry/machinery.ts:637-678`; `engine/machinery-system.ts:1139-1235` (`:1190-1195`) | Executed | Pass |
| 500 km service clock `MACHINE_SERVICE_DISTANCE_KM = 500` has no caller; `machineServiceOverdue` and `machineOdometerKm` have no callers | source-verified | `machinery.ts:338`, `:406-408`, `:1361-1368`; no call sites | Effective | **Fail (F-SGT-06)** |
| Odometer accumulates only under `realism_v1` and is never read to gate service | source-verified | `machinery.ts:1375-1390`; `machinery-system.ts:973-988` | Effective | **Fail (F-SGT-06)** |
| `machineMaintenanceCostCents = round(value × 2%) + 12000` | source-verified | `machinery.ts:152-153`, `:166-172`; night cost at `machinery-system.ts:1152-1164` | Effective | Pass |
| `breakdownHazard = min(.25, .01 + .15 × ((100−condition)/100) × min(1,hours/10))`; night adds neglect/cold and caps at .6 | source-verified | `machinery.ts:201-211`; `machinery-system.ts:204-217` | Effective | Pass |
| `rollBreakdown` keys the seeded draw by `machineId` (independent per truck) | source-verified | `machinery.ts:224-241`; `machinery-system.ts:220-227` | Executed | Pass |
| Breakdown sets `outOfService`, `readyTick` +2 days (+5 if condition <20), `partsStatus` from spare-parts inventory, on that unit alone | source-verified | `machinery-system.ts:229-247`; `readyTickAfterDays` `machinery.ts:644-653` | Effective | Pass |
| Only orders bound to the broken machine are paused; other machines keep working | source-verified | `machinery-system.ts:262-290` | Effective | Pass |
| `schedule_maintenance` is the advertised recovery for service-due; `repair_machine` for breakdown | source-verified | `observe-alerts.ts:717-726`, `:1499` | Observable | Pass |

## Full trace

**Public tool / action and exact schema.** `schedule_maintenance` (`machinery`, `phase: E`) at `tools/registry/machinery.ts:637-678`; schema keys (`input-schema-fallbacks.json#tools.schedule_maintenance`) include `machineId`/`machine_id`. `get_machinery_status` returns `hoursUntilService`, `dueInHours`, `maintenanceScheduled`, `outOfService`, `readyTick`, `partsStatus`, `repairTimeDays`, `repairVendor`. `repair_machine` is stage 7.

**Registration / availability predicate.** One registration; no availability predicate; dry-run wrapped (machinery domain).

**Handler.** `schedule_maintenance.invoke`: finds machine by id, refuses if already scheduled (`MAINTENANCE_ALREADY_SCHEDULED`), sets `maintenanceScheduled: true`, reports `machineMaintenanceCostCents`.

**Engine mutation.** At Night, `runScheduledMaintenance` (`machinery-system.ts:1139-1235`) filters machines with `maintenanceScheduled`, charges `partsCents + fixedFee` (floored by `machineMaintenanceCostCents`), refuses with `MAINTENANCE_DEFERRED` if cash is short, otherwise applies `repairMachine(machine, 100 − condition, 0)`, sets `outOfService: false`, `lastServiceEngineHours = engineHours`, clears the flag, posts `repairs`/`cash` ledger, emits `MAINTENANCE_COMPLETED`. A second truck with its own flag is serviced independently.

**Scheduler / Night caller.** `createMachinerySystem.run` calls `runScheduledMaintenance` only when `next.clock.phase === 'night'` (`machinery-system.ts:301-303`). Breakdown/wear per active order at `:159-260`; paused orders at `:262-290`.

**Persisted state + invariants.** `MachineState.engineHours`, `lastServiceEngineHours`, `outOfService`, `readyTick`, `partsStatus`, `workshopJobId`, `odometerKm` (realism only); invariants check safe-integer/non-negative condition and values (`invariants.ts:896-903`), unique bound machines (`:842`).

**Observation / alert.** `observe-alerts.ts:717-726` emits `shop:due_service:<machineId>` with enabling tool `schedule_maintenance`; `MACHINE_BREAKDOWN → repair_machine` mapping at `:1499`; paused-operator orders surface `repair_machine` + `activate_work_order` (`lat.md/tools.md:24`).

**Ledger / NAV settlement.** Maintenance/repair posts `repairs`/`cash`; repair restores condition and recomputes resale through `withRecomputedResale` (`machinery.ts:286-298`), which feeds machinery NAV once.

## Gate assessment

- **Exposed / Reachable / Executed — pass.** Clocks and breakdown are real per `machineId`; no runtime probe run.
- **Effective — partial.** The 100-hour clock and breakdown are effective; the 500-km clock is a dead constant.
- **Observable and recoverable — pass.** Due/breakdown alerts name the next tool; recovery works at Night and via `repair_machine`.
- **Settled and durable — pass.** Condition, hours, readyTick and ledger survive ticks.
- **Repeatable and economical — partial.** A second season resets nothing implicitly; hours/condition persist. The missing distance clock distorts service economics for a high-mileage truck.

Evidence class: **source-verified**; runtime **not re-probed**.
