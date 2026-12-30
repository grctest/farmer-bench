# 06 — Wear, service and breakdown

## Scope

Verify `applyMachineWear` (min(5, h × factor × 0.1 × condition multiplier), cold 4 vs mild 0.5), the 100 h / 500 km service interval, `runScheduledMaintenance`, `breakdownHazard`, `machineWorkRateFactor`, `machineGrounded` / `GROUNDED_CONDITION`, and that these are live for the wagon.

## Evidence matrix

| Gate | Public surface / symbol | Handler / engine | Persisted | Evidence |
|---|---|---|---|---|
| Wear | `applyMachineWear` (`machinery.ts:252`) | `min(5, hours × wearFactor × 0.1 × weatherMultiplier)`; `mix_tmr` passes `wearFactor = freezing ? 4 : 0.5` | `condition`, `engineHours`, `resaleValueCents` recomputed | source-verified |
| Cold vs mild | `COLD_WEAR_MULTIPLIER` 4 (`machinery.ts:154`), `isFreezingSeason` | freezing by temperature when supplied, else calendar days ≤45 / ≥330 | `appliedWearMultiplier` (work-order path), `weatherWearDeltaPct` | source-verified |
| Service interval | `machineHoursUntilService` (`machinery.ts:227`), `MACHINE_SERVICE_INTERVAL_HOURS` 100 | 100 h engine hours or `MACHINE_SERVICE_DISTANCE_KM` 500 | `engineHours`, `lastServiceEngineHours`, `odometerKm` | source-verified |
| Service overdue gate | `machineServiceOverdue` (`machinery.ts:792`) | `mix_tmr` selection excludes overdue wagons; refusal names `schedule_maintenance` | — | source-verified |
| Schedule service | `schedule_maintenance` (order 47, phase `E`, `machinery.ts:1731`) | `SERVICE_NOT_DUE` unless overdue; sets `maintenanceScheduled` | `maintenanceScheduled` | source-verified |
| Night service | `runScheduledMaintenance` (`machinery-system.ts:2829`) | Charges `machineMaintenanceCostCents` (condition-gain quote floored at NAV gain), restores to 100, resets hours & odometer; insufficient cash defers with `MAINTENANCE_DEFERRED` | ledger `repairs`/`cash`; machine condition | source-verified |
| Breakdown hazard | `breakdownHazard` (`machinery.ts:288`), `machineBreakdownProbability` cap 0.6 | Rolled only inside the Night fleet pass for machines with an operating work order (`machinery-system.ts:431-505`) | `outOfService`, `readyTick`, `repairTimeDays` | source-verified |
| Breakdown on mixing | — | `mix_tmr` never calls `breakdownHazard`/`rollBreakdown`; a mix cannot break the wagon | — | source-verified |
| Work rate | `machineWorkRateFactor` 1 at ≥70, 0.8–0.9 at 40–69, 0 below 40 (`machinery.ts:362`) | Used by scheduler dispatch, parlor collect and bulk tank; **not** by `mix_tmr` | — | source-verified |
| Grounding | `GROUNDED_CONDITION` 40, `machineGrounded` | `mix_tmr` excludes and refuses a grounded wagon (`NO_CAPABLE_EQUIPMENT`, `repair_machine`) | `condition` | source-verified |

## Trace

`mix_tmr` calls `applyMachineWear` directly (no work order), so wear and engine hours are real and persisted. At 100 engine hours the wagon becomes `machineServiceOverdue`; the next `mix_tmr` refuses until `schedule_maintenance` → the Night `runScheduledMaintenance` service runs. The service cost is derived by `machineMaintenanceCostCents` and skips when cash is short.

Breakdown and work-rate are **not** on the mix path. They only fire for a `construct` work order (infrastructure construction) bound to the wagon. A condition-60 wagon therefore mixes at full effect.

## Gate verdicts

- **Exposed:** pass — wear, service, repair, status all have tools.
- **Reachable:** pass for wear/service; breakdown/work-rate are unreachable from `mix_tmr`.
- **Executed:** pass for `applyMachineWear`, service scheduling and Night service.
- **Effective:** **partial** — breakdown hazard does not roll and work-rate does not slow mixing.
- **Observable:** pass — condition, hours to service, `grounded`, `outOfService`.
- **Settled:** pass — maintenance ledger entry with NAV certificate.
- **Repeatable:** pass for wear/service over a year.

## Findings

- TMR-F05 (Medium): `breakdownHazard` and `machineWorkRateFactor` are not applied in the TMR mix path.
- TMR-F01 (High): service is reachable in principle, but the fuel dead-end stops the wagon long before 100 h in practice.

## Status

Evidence class: `source-verified`. Runtime probe: not performed. Outcome: **partially functional**.
