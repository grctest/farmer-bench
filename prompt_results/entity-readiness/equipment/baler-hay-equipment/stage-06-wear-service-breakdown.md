# Stage 6 — Wear, service and breakdown

**Question:** Does `applyMachineWear` add `min(5, hours × wearFactor × 0.1 × weatherMultiplier)`, is service due at 100 h / 500 km and charged 2% of value + 12,000¢, and does `breakdownHazard` fire on a live tick with a disclosed alert?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not re-probed | — |

## Evidence matrix

| Claim | Location | Class | Verdict |
|-------|----------|-------|---------|
| Wear `min(5, hours·wearFactor·0.1·weather)` persisted | `src/farmbench/engine/machinery.ts:276` `applyMachineWear` | source-verified | Pass |
| Service interval 100 h; 500 km distance | `MACHINE_SERVICE_INTERVAL_HOURS` `:252`; `MACHINE_SERVICE_DISTANCE_KM` `:642`; `machineHoursUntilService` `:257` | source-verified | Pass |
| Odometer accumulates in every ruleset | `applyMachineOdometer` `src/farmbench/engine/machinery-system.ts:2323`, called `:674` | source-verified | Pass |
| Service charges 2% of value + 12,000¢ | `machineMaintenanceCostCents` `machinery.ts:267`; `runScheduledMaintenance` `machinery-system.ts:2614` | source-verified | Pass |
| Breakdown `min(0.25, 0.01 + 0.15·((100−c)/100)·min(1,h/10))`, combined cap 0.6 | `breakdownHazard` `machinery.ts:317`; `machinery-system.ts:440-446` | source-verified | Pass |
| Work-rate factor 1 / 0.8–0.9 / grounded | `machineWorkRateFactor` `machinery.ts:374`; used `scheduler/index.ts:1030` | source-verified | Pass |
| `SERVICE_DUE` / breakdown alerts | `runScheduledMaintenance` notice; `outOfService`/`readyTick` | source-verified | Pass |

## Trace

Night machinery pass per bound machine → `hours` from progress → `probability = breakdownHazard(machine, hours)` (+ neglect + cold, capped 0.6) → `rollBreakdown` → on break: wear applied, `outOfService`, `readyTick`, parts status → scheduler pauses grounded orders → `SERVICE_DUE` notice when overdue → `runScheduledMaintenance` debits the quote or defers on insufficient cash.

## Specifics and gaps

- The baler implement accrues engine hours and wear; the tractor also accrues. Both are real.
- `breakdownHazard` returns 0 for zero hours, so no phantom hazard on idle ticks.
- No runtime probe of the breakdown roll.
