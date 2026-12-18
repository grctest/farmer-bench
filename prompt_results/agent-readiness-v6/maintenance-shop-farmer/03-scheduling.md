# Stage 3 — Scheduling

Persona question: can the agent schedule service in the evening, see a truthful cost preview, have it execute at Night, fail safely on cash shortage, emit completion notices, and coexist with shop service jobs without clearing a pending repair downtime?

## Gate result

| Gate | Verdict | Evidence |
| --- | --- | --- |
| Exposed | Pass | Single `schedule_maintenance` entry, order 47, domain `machinery`, phase `E` (evening). Schema includes `machineId`/`machine_id`. [S] |
| Reachable | Pass | Evening phase, no prerequisite; gated by `serviceDue` (hour or km interval crossed) with `SERVICE_NOT_DUE` + remaining hours/km disclosed. [S] |
| Executed | Pass | `maintenanceScheduled=true` stamped; Night `runScheduledMaintenance` is a live `createMachinerySystem` caller (`machinery-system.ts:672-674`); service posts balanced `repairs`/`cash` entry. [S] |
| Effective | Pass | Night write sets condition to 100 through `repairMachine` → `withRecomputedResale`, resets `lastServiceEngineHours` and `odometerKm`, clears `maintenanceScheduled`. Cost = `max(dealer quote, NAV gain)` so service cannot mint NAV. [S] |
| Observable/recoverable | Pass | `SERVICE_DUE`, `MAINTENANCE_DEFERRED`, completion notice; `get_machinery_status` publishes `maintenanceScheduled`, `hoursUntilService`, `dueInKm`. [S] |
| Settled/durable | Pass | One balanced posting on success; on cash failure the booking is cleared and no partial post occurs; invariants run on committed state. [S] |
| Repeatable/economical | Pass | Second booking rejected with `MAINTENANCE_ALREADY_SCHEDULED`; failure clears the flag so a retry after borrowing succeeds. [S] |

## Complete trace

- **Public tool / exact schema.** `src/farmbench/tools/registry/machinery.ts:1609-1676` `schedule_maintenance`: domain `machinery`, action `schedule_maintenance`, phase `'E'`, description "Schedule routine machine service for the upcoming Night tick." Handler reads `machineId` via `stringArg`. Provider keys include `machineId`/`machine_id` because "machine" is described. [S]
- **Registration and availability.** `machineryToolEntries` spread into `TOOL_REGISTRY`; `TOOLS_BY_PHASE` includes it only for `evening`; dispatcher phase gate rejects calls in other phases with `PHASE_NOT_ALLOWED` + `enablingTool:'advance_one_day'` (`src/farmbench/runner/dispatcher.ts:1174-1192`). [S]
- **Handler.** Unknown machine → `UNKNOWN_MACHINE`; already booked → `MAINTENANCE_ALREADY_SCHEDULED`; not due → `SERVICE_NOT_DUE` with `hoursUntilService`, `odometerKm`, `serviceIntervalHours`, `serviceDistanceKm` (and `enablingTool:'manage_livestock action:collect'` for the parlor). On success stamps `maintenanceScheduled=true` and returns `costCents: machineMaintenanceCostCents(machine)`, `scheduledFor:'night'`. [S]
- **Engine mutation.** `machineServiceOverdue` = `machineHoursUntilService<=0 || odometerKm>=500` (`src/farmbench/engine/machinery.ts:747-755`; interval constants 100 h and `MACHINE_SERVICE_DISTANCE_KM`). `runScheduledMaintenance` (`src/farmbench/engine/machinery-system.ts:2679-2790`) selects machines with `maintenanceScheduled || (not outOfService && overdue)`, emits a once-keyed `SERVICE_DUE` notice, computes `costCents = machineMaintenanceCostCents(machine)` (`machinery.ts:253-261` = `max(dealerRepairQuoteCents(machine, 100-condition, false), withRecomputedResale(machine,100).resaleValueCents - machine.resaleValueCents)`), and on sufficient cash writes:
  ```
  serviced = { ...repairMachine(machine, 100-machine.condition, 0).machine,
               outOfService: pendingRepairTick !== undefined,
               readyTick: pendingRepairTick ?? 0,
               lastServiceEngineHours: machine.engineHours ?? 0,
               odometerKm: 0, maintenanceScheduled: false }
  ```
  `pendingRepairTick` is the machine's existing `readyTick` when still out of service; the service therefore **preserves** pending repair downtime instead of clearing it (previously open item now resolved). [S]
- **Scheduler/Night caller.** `createMachinerySystem.run` calls `runScheduledMaintenance(next)` only on `clock.phase === 'night'`, after the same pass's wear, fire/calibration and odometer steps (`machinery-system.ts:663-688`). The machinery system is reached via the engine system list on every tick; the scheduler system separately runs `runNightAutomations` at Night (`lat.md/scheduler.md#Scheduling loop`, `simulation#Tick ordering`). [S]
- **Persisted state / invariants.** `maintenanceScheduled`, `engineHours`, `lastServiceEngineHours`, `odometerKm`, `outOfService`, `readyTick`, `condition`, `resaleValueCents`, `fullConditionValueCents`; ledger postings; `assertStateInvariants` after each dispatcher commit. [S]
- **Observation/alert.** `SERVICE_DUE` notice on the day the interval crosses; `MAINTENANCE_DEFERRED` notice when cash is short, with the booking cleared; `shopAlerts` also emits a `shop:service-due:<machineId>` alert after a completed non-service repair job ("use schedule_maintenance"), `src/farmbench/engine/shop.ts:504-516`. [S]
- **Ledger/NAV settlement.** Only on success: `{repairs debit costCents, cash credit costCents}` via `applyEffects` (`src/farmbench/engine/machinery-system.ts:2763-2780`); no posting on cash failure. NAV rises once because `withRecomputedResale` recomputes resale from the stable full basis with the hours/age haircut. [S]

## Interaction with shop service jobs

A shop `kind:'service'` job (`src/farmbench/engine/shop.ts#completeRepairJob:449-455`) already resets `lastServiceEngineHours`, `odometerKm` and `maintenanceScheduled`. `runScheduledMaintenance` also resets those clocks independently. Because both routes write the same state fields from state-derived truth, there is no double-reset or NAV compounding. However, `completeReadyRepairs` can release an open shop job at `readyTick` before `completeRepairJob` applies the condition gain — see [04-repair-jobs.md](04-repair-jobs.md) / MSH-19. [S]

## Evidence matrix

| Claim | Class | Source |
| --- | --- | --- |
| Evening-only exposure, single registration | [S] | `registry/machinery.ts:1609-1617`; `registry.ts:983-999` |
| Service gate and disclosed countdown | [S] | `registry/machinery.ts:1642-1661`; `machinery.ts#machineServiceOverdue:747-755` |
| Live Night wiring | [S] | `machinery-system.ts:672-674` |
| Cost preview equals Night debit | [S] | `registry/machinery.ts:1670`; `machinery-system.ts:2723,2763-2780` |
| Cash failure defers without partial post | [S] | `machinery-system.ts:2724-2747` |
| Pending repair readyTick preserved by service | [S] | `machinery-system.ts:2749-2762` |
| NAV cannot be minted by scheduled service | [S] | `machinery.ts#machineMaintenanceCostCents:253-261` |
| Runtime 365-day scheduling outcomes | Not re-probed | Static evidence only |

## Stage verdict

**Fully functional** on source evidence: this stage passes all seven gates, including the previously stale-`readyTick` concern now resolved in `runScheduledMaintenance`.
