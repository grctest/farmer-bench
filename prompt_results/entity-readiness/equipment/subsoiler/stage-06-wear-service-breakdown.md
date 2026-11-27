# Stage 6 — Wear, service and breakdown

Verdict: **Partially functional.** Wear, cold/mud multipliers, breakdown hazard and work-rate factor are live and consume real condition; service cadence is advertised but not enforced, and scheduled maintenance is an ungated full-condition reset.

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
|---|---|---|
| Wear = min(5, hours × wearFactor × 0.1 × weatherMultiplier) | `engine/machinery.ts#applyMachineWear:175-198`, `#weatherWearMultiplier:95` | source-verified |
| Cold wearFactor 2 vs mild 0.5; cold multiplier 2 | `machinery-system.ts:218`, `machinery.ts#COLD_WEAR_MULTIPLIER:83` | source-verified |
| Service due at 100 h / 500 km; cost 2% of value + 12,000¢ | `machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS:151`, `#MACHINE_SERVICE_DISTANCE_KM:338`, `#machineHoursUntilService:156`, `#machineMaintenanceCostCents:166` | source-verified |
| `breakdownHazard = min(.25, .01+.15*((100-cond)/100)*min(1,hours/10))`; engine caps total at .6 | `machinery.ts#breakdownHazard:201-211`; `machinery-system.ts:204-217` | source-verified |
| `machineWorkRateFactor`: 1 at ≥70, 0.8–0.9 at 40–69, clamps below 40 to 0.8 | `machinery.ts#machineWorkRateFactor:214-221` | source-verified |
| `schedule_maintenance` has no due gate; `runScheduledMaintenance` restores condition to 100 for flat cost | `tools/registry/machinery.ts#schedule_maintenance:639-676`; `machinery-system.ts#runScheduledMaintenance:1139-1234` | source-verified (SUB-07) |
| Work-rate factor reduces real productive hours | `scheduler/index.ts:598-602` | source-verified |

## Full trace

- **Public tool/action + schema.** `schedule_maintenance` (`tools/registry/machinery.ts:639`), `get_machinery_status`, `configure_machine`; schema admits `machineId`.
- **Registration/availability predicate.** `schedule_maintenance` phase E, single registration; no available predicate; `dry_run` domain machinery.
- **Handler.** `schedule_maintenance` only deduplicates an in-flight request and stamps `maintenanceScheduled: true` (`:645-675`); no check of `machineHoursUntilService`/odometer.
- **Engine mutation.** Night `runScheduledMaintenance` computes `appliedGain = 100 - condition` and calls `repairMachine` to full, posts repairs/cash, clears flag, sets `lastServiceEngineHours = engineHours`. Separately `createMachinerySystem` applies `applyMachineWear` and rolls breakdown each active order; wear lowers `condition` and recomputes resale via `withRecomputedResale`.
- **Scheduler/Night caller.** `machinery-system.ts:301-303` night maintenance; `scheduler/index.ts:1577-1585` posts wear cents; `:1597-1608` applies completion wear.
- **Persisted state + invariants.** `MachineState.condition`, `engineHours`, `lastServiceEngineHours`, `maintenanceScheduled`, `mudWorkHours`, `weatherWearDeltaPct`; invariants bound resale/purchase and machine ids.
- **Observation/alert.** `get_machinery_status` publishes `hoursUntilService`, `dueInHours`, `grounded`, `mudWorkHours`; `DUE_SERVICE` notice maps to `schedule_maintenance` (`observe-alerts.ts:1512`).
- **Ledger/NAV settlement.** Wear `repairs` debit via `postWorkOrderCosts`; maintenance posts repairs/cash; NAV resale recomputed from condition (`machinery.ts#withRecomputedResale:286`, `scoring.ts:461`).

## Gates (7)

| Gate | Status | Note |
|---|---|---|
| Exposed | Pass | Status + maintenance tools present. |
| Reachable | Pass | Cash gate at night only. |
| Executed | Pass | Wear/breakdown/maintenance runs. |
| Effective | Partial | Maintenance is unconditional full reset (SUB-07). |
| Observable+recoverable | Pass | Service hours and breakdown alerts disclosed. |
| Settled+durable | Pass | Ledger/condition persist. |
| Repeatable+economical | Fail | 2%+12,000¢ resets 100 condition any night, defeating wear economics. |

## Findings

SUB-07 (High), SUB-13 (Low — hazard cap doc drift). See `findings-and-fixes.md`.
