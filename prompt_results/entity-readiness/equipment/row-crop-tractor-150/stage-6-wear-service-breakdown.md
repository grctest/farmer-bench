# Stage 6 — Wear, service and breakdown

**Stage verdict:** Functional for the 100-hour clock, condition-based grounding and breakdown downtime; the 500 km interval is dead in `standard`. Evidence `source-verified`; runtime `not re-probed`.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| `machineHoursUntilService` triggers at 100 engine-hours | `engine/machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS:151`, `#machineHoursUntilService:156-163`; exposed `machinery.ts:245-246`, `observe-alerts.ts:718` | `source-verified` | Observable | Pass |
| 500 km service interval | `engine/machinery.ts#MACHINE_SERVICE_DISTANCE_KM:338`, `#machineServiceOverdue:406-408` ("500 km element is tracked by trucks"); `#recordMachineDistanceKm:1375-1390` returns unchanged outside `realism_v1`; `machinery-system.ts#applyMachineOdometer:973-988` realism-only | `source-verified` | Effective | **Fail** in default `standard` ruleset (`RC150-005`) |
| `machineMaintenanceCostCents` = 2% of value + 12000¢ | `engine/machinery.ts:152-153,166-172` | `source-verified` | Effective | Pass |
| `breakdownHazard = min(.25, .01 + .15 × ((100−condition)/100) × min(1,hours/10))`, capped 0.6 with neglect/cold | `engine/machinery.ts#breakdownHazard:201-211`; `machinery-system.ts:204-217` (adds neglect + `coldRisk`, `Math.min(0.6, probability)`) | `source-verified` | Executed | Pass |
| Breakdown sets `outOfService`, ready in 2 days (5 if condition <20), pauses bound orders; `schedule_maintenance` recovers | `machinery-system.ts:229-247,262-275`; `readyTickAfterDays:machinery.ts:645-653`; `schedule_maintenance` handler `machinery.ts:639-677`; Night `runScheduledMaintenance:machinery-system.ts:1139-1235` | `source-verified` | Executed / Observable | Pass |
| 100 h overdue is a hard work gate | `machineCapabilityVerdict` (`scheduler/machine-capability.ts:74-104`) checks only condition/outOfService/delivery; `machineServiceOverdue` has no binding caller | `source-verified` | Reachable | **Fail** — only a `DUE_SERVICE` notice and rising hazard (`RC150-005`) |

Source-derived arithmetic (no runtime implication): the opening 150-hp tractor (condition 55, 5800 h) has `breakdownHazard(4h) = 0.01 + 0.15 × 0.45 × 0.4 = 0.037`, plus neglect uplift (overdue hours proxy capped at 40 debt points) and cold risk if summer diesel in freeze, clamped at 0.6. A service on that unit costs `manageround(3,800,000 × 0.02) + 12,000 = 88,000¢` from the minted basis, or from its full-condition basis `round(6,909,091 × 0.02)+12,000 ≈ 150,182¢`.

## Full end-to-end trace

- **Public tool / exact schema:** `schedule_maintenance` (`action: schedule_maintenance`, phase `E`, closed schema admits `machineId`/`machine_id`); `get_machinery_status` for `hoursUntilService`/`dueInHours`; `repair_machine` for breakdown recovery.
- **Registration / availability predicate:** `schedule_maintenance` once at `tools/registry/machinery.ts:636-678`; status at `:181`; no availability predicate.
- **Handler:** `schedule_maintenance` invoke `machinery.ts:645-676` sets `maintenanceScheduled: true` (idempotent: `MAINTENANCE_ALREADY_SCHEDULED`); `repair_machine` invoke `tools/registry/machinery-repair.ts:39-295`.
- **Engine mutation:** tick sets `outOfService`, `readyTick`, `partsStatus`, `workshopJobId`, `coldStartRiskPct`, applies wear; Night service restores condition to 100, stamps `lastServiceEngineHours`, clears `maintenanceScheduled`, posts cost.
- **Scheduler / Night caller:** `createMachinerySystem` at `machinery-system.ts:144-376` runs every tick; `runScheduledMaintenance` only when `next.clock.phase === 'night'` (`:301-303`); work-order pause at `:262-290`.
- **Persisted state + invariants:** `machine.condition/engineHours/lastServiceEngineHours/outOfService/readyTick/maintenanceScheduled`; `assertStateInvariants` unique ids (`invariants.ts:795`) and safe-integer money (`:896-905`).
- **Observation / alert:** status `outOfService`, `readyTick`, `hoursUntilService`, `maintenanceScheduled`, `partsStatus`, `repairTimeDays` (`machinery.ts:244-258`); `MACHINE_BREAKDOWN → repair_machine`, `DUE_SERVICE → schedule_maintenance`, `REPAIR_COMPLETED` passive (`observe-alerts.ts:1499,1517`).
- **Ledger / NAV settlement:** Night service posts `repairs`/`cash` once (`machinery-system.ts:1196-1213`); breakdown wear changes NAV via `withRecomputedResale`; `maintenanceScheduled` deferred if cash insufficient (`:1165-1188`).
- **Callers / rollback / duplicates / units:** `machineServiceOverdue` has no binding caller; breakdown dedup uses a `broken` Set per tick; `readyTick` uses whole days × 4 ticks; wear clamped to 5 points.

## Finding references

- `RC150-005` — 500 km service interval dead and 100 h not a hard gate (Medium).
- `RC150-013` — breakdown wear path hardcodes `wearFactor: 2` (Low).
