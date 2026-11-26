# Stage 7 — Wear, service and breakdown

Verdict: **Fully functional**. Every listed helper has a live caller on the tick or tool path, and the arithmetic matches the advertised formulas. The 500 km service element is documented as truck-only, so it is not applicable to a tractor-mounted mower.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `schedule_maintenance`, `repair_machine`, `get_machinery_status`, `manage_shop` registered |
| Reachable | Pass | Service scheduled in phase E; cash gate and `MAINTENANCE_ALREADY_SCHEDULED` guard |
| Executed | Pass | `createMachinerySystem.run` applies wear and rolls breakdown; Night runs `runScheduledMaintenance` |
| Effective | Pass | Condition/hours persist; hazard responds to condition and hours; service restores condition to 100 |
| Observable + recoverable | Pass | `hoursUntilService`, `due_service` alert, `MAINTENANCE_DEFERRED`, breakdown alert naming `repair_machine` |
| Settled + durable | Pass | Service posts balanced `repairs`/`cash` entry and clears the schedule flag |
| Repeatable + economical | Pass | Repeating a service requires a fresh tool call; overdue state succeeds after cash is available |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Wear formula | `machinery.ts:175-198` (`applyMachineWear`) | `min(5, hours×wearFactor×0.1×weatherWearMultiplier)`, condition clamped ≥0 | source-verified |
| Hours/condition persisted | `machinery.ts:184-197`, `machinery.ts:286-298` | `engineHours += hours`, resale recomputed in same write | source-verified |
| Service interval 100 h | `machinery.ts:151,156-163` (`machineHoursUntilService`) | `max(0,100−(engineHours−lastServiceEngineHours))`; 500 km tracked by trucks only (`:405-408`) | source-verified |
| Night service runner | `machinery-system.ts:301-303,1139-1235` | `runScheduledMaintenance` on Night for flagged machines; cost `max(parts+fee, 2% purchase+fee)` | source-verified |
| Breakdown hazard | `machinery.ts:201-211` | `min(0.25, 0.01+0.15×((100−condition)/100)×min(1,hours/10))` | source-verified |
| Live hazard + 0.6 cap | `machinery-system.ts:204-217,220-248` | neglect/cold uplift added then `Math.min(0.6, probability)`; `rollBreakdown` seeded | source-verified |
| Disclosed alert | `machinery-system.ts:262-290`, `observe-alerts.ts:1499,1515` | paused order `machine breakdown`; enabling tool `repair_machine`; `shop:due_service` → `schedule_maintenance` | source-verified |
| Cost components | `machinery.ts:152-153,165-172` | 2% parts rate + 12,000¢ fee basis (floor); `repairQuoteCents` part for condition deficit | source-verified |

## Full trace

1. **Public tool/action + schema.** `schedule_maintenance({machineId})` (`registry/machinery.ts:639-676`); `get_machinery_status`; `manage_shop` (`registry/shop.ts`).
2. **Registration/availability.** `schedule_maintenance` order 47, phase E; no state predicate.
3. **Handler.** `schedule_maintenance` sets `maintenanceScheduled:true` and returns advertised cost via `machineMaintenanceCostCents` (`registry/machinery.ts:672`).
4. **Engine mutation.** Tick wear in `createMachinerySystem.run` (`machinery-system.ts:159-260`); Night `runScheduledMaintenance` restores condition and sets `lastServiceEngineHours`.
5. **Scheduler/Night caller.** Breakdown pauses bound work orders (`machinery-system.ts:262-290`); `completeReadyRepairs` returns machines at `readyTick` (`:493-533`).
6. **Persisted state + invariants.** `condition`, `engineHours`, `lastServiceEngineHours`, `maintenanceScheduled`, `outOfService`, `readyTick`, `coldStartRiskPct`.
7. **Observation/alert.** `hoursUntilService`, `dueInHours`, `MAINTENANCE_DEFERRED/COMPLETED`, `REPAIR_COMPLETED`, breakdown pause alert.
8. **Ledger/NAV settlement.** Service and repair post `repairs`/`cash`; condition restoration updates `resaleValueCents` and hence NAV (`scoring.ts:461-464`).
9. **Evidence class.** Source-verified; no runtime probe.

## Findings

- No Critical/High finding in this stage. FC-12 (Medium) records that the advertised "2% + 12,000¢" is a floor, not the exact charge, and that a scheduled service restores to 100 condition irrespective of `machineServiceOverdue`; FC-13 (Low) records the 0.25-vs-0.6 cap documentation split.
