# Stage 6 — Wear, service and breakdown

**Stage verdict: Fully functional.** Every advertised formula is implemented and wired into the machinery tick and scheduler: wear cap/minimum, cold vs mild wear factor, weather multipliers, 100 h service cadence, 2% + 12,000¢ maintenance basis, hazard cap 0.6, and condition-banded work rate reducing real acres. All claims `source-verified`; runtime **not re-probed**.

## Evidence matrix

| Claim | Source symbol (`file:line`) | Evidence class | Gate |
|---|---|---|---|
| Wear = min(5, hours × wearFactor × 0.1 × weatherMultiplier) | `src/farmbench/engine/machinery.ts:175-198` `applyMachineWear`; multiplier at 95-118 | source-verified | Effective |
| Cold-season wearFactor 2 vs 0.5 mild; freezing predicate weather-driven with calendar fallback | `engine/machinery-system.ts:181`, `218`; `machinery.ts:83`, `939-944` `isFreezingSeason` | source-verified | Effective |
| Service every 100 h (500 km is truck-only) | `machinery.ts:150-163` `MACHINE_SERVICE_INTERVAL_HOURS`/`machineHoursUntilService`, `338` distance constant, `405-408` `machineServiceOverdue` | source-verified | Reachable |
| Maintenance quote 2% of value + 12,000¢ | `machinery.ts:152-153`, `166-172` `machineMaintenanceCostCents` | source-verified | Effective |
| `breakdownHazard` = min(.25, .01 + .15 × ((100−condition)/100) × min(1, hours/10)); tick adds neglect/cold and caps at 0.6 | `machinery.ts:201-211`; `machinery-system.ts:204-217` | source-verified | Effective |
| `machineWorkRateFactor`: 1 at ≥70; 0.8–0.897 at 40–69; grounded below 40 via `machineGrounded` | `machinery.ts:214-221`, `331-332`, `401-403` | source-verified | Effective |
| Work rate reduces real acres: productiveHours = hours × factor → `advanceWorkOrder` | `engine/scheduler/index.ts:598-620`; `engine/scheduler/work-orders.ts:847-863` | source-verified | Effective |
| Breakdown pauses the work order with `machine breakdown` reason; repair auto-resumes on completion | `machinery-system.ts:262-275`; `lat.md/scheduler.md:67` (resume seam) | source-verified | Observable / Recoverable |
| Condition/resale writes are canonical via `withRecomputedResale` | `machinery.ts:286-298` | source-verified | Settled |

## End-to-end trace

1. **Public tool / action + exact schema.** `get_machinery_status` (`tools/registry/machinery.ts:184-303`) exposes `hoursUntilService`, `grounded`, `mudWorkHours`, `weatherWearDeltaPct`; `schedule_maintenance` (639-676); `repair_machine` (stage 7); no separate "wear" tool — wear is a system effect.
2. **Registration / availability predicate.** `machineryToolEntries` → `TOOL_REGISTRY`; the machinery system is created by `createStandardSystems` (`engine/systems.ts:192`) and ordered at `tick.ts:20-35`.
3. **Handler.** `schedule_maintenance.invoke` sets `maintenanceScheduled:true` and reports `costCents = machineMaintenanceCostCents(machine)` (see F-06 for the quote mismatch at settlement).
4. **Engine mutation.** `createMachinerySystem.run` iterates machines with an active order having `lastProgressTick === clock.ticks` (`machinery-system.ts:159-167`), computes weather context (174-180), rolls breakdown (220-248), applies wear (232/249), draws fuel (253-258), and pauses broken/dry orders (262-290).
5. **Scheduler / Night caller.** `runScheduler` advances orders and consumes `machineWorkRateFactor` (`scheduler/index.ts:598-620`); Night calls `runScheduledMaintenance`, lay-up and cold exposure (`machinery-system.ts:301-309`).
6. **Persisted state + invariants.** `condition`, `engineHours`, `fullConditionValueCents`, `resaleValueCents`, `mudWorkHours`, `weatherWearDeltaPct`, `outOfService`, `readyTick` persist; invariants check non-negative machine values (`invariants.ts:896-905`).
7. **Observation / alert.** `get_machinery_status` plus `REPAIR_COMPLETED`, `MAINTENANCE_COMPLETED/DEFERRED`, `SAFETY_INCIDENT` notices; paused-order alert naming `repair_machine` and `activate_work_order` (`lat.md/tools.md:24`).
8. **Ledger / NAV settlement.** Wear lowers resale through `withRecomputedResale` and feeds NAV machinery bucket (`engine/scoring.ts:461-462`); service/repair costs post `repairs`/`cash` (machinery-system.ts:1196-1213).
9. **Exact source symbols**: as listed. **Evidence class:** `source-verified`; no dispatcher probe.

## Seven gates

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | Status/maintenance tools expose all relevant fields. |
| Reachable | Pass | Service and repair reachable with correct cash/capacity predicates. |
| Executed | Pass | Machinery tick and scheduler are in the canonical system set. |
| Effective | Pass | Wear, hazard, work rate and grounded all change real state/acres. |
| Observable + recoverable | Pass | Condition, hours, grounds and paused-order alerts are published. |
| Settled + durable | Pass | Canonical condition→resale write; ledger-balanced costs. |
| Repeatable + economical | Pass (technical) | Second cycle accumulates hours/condition monotonically; no runtime replay. |

**Stage finding links:** F-06 (Medium) is a cost-disclosure mismatch at maintenance settlement, not a failed wear/service mechanic.
