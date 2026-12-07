# Stage 7 — Wear, service and breakdown

**Question:** Does wear persist, service count down at 100 h / 500 km and debit 2% + 12,000¢, and does `breakdownHazard` fire on a live tick with an alert?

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
| `min(5, hours·wearFactor·0.1·weather)` persisted | `applyMachineWear` `machinery.ts:276` | source-verified | Pass |
| Service 100 h / 500 km countdown | `machineHoursUntilService` `:257`; `MACHINE_SERVICE_DISTANCE_KM` `:642` | source-verified | Pass |
| Odometer every ruleset | `applyMachineOdometer` `machinery-system.ts:2323`, `:674` | source-verified | Pass |
| Service debit 2% + 12,000¢ | `machineMaintenanceCostCents` `machinery.ts:267`; `runScheduledMaintenance` `machinery-system.ts:2614` | source-verified | Pass |
| Breakdown formula + cap 0.6 | `breakdownHazard` `machinery.ts:317`; `machinery-system.ts:440-446` | source-verified | Pass |
| Live alert | `SERVICE_DUE` notice; `outOfService` | source-verified | Pass |

## Trace

Night per-machine → hazard roll → break sets out-of-service → scheduler pauses → service notice → maintenance debit/defer.

## Specifics and gaps

- Stone-load vibration is not a special wear multiplier; the picker uses the shared wear curve.
