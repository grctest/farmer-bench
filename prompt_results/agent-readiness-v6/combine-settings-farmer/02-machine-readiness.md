# Stage 2 - Machine readiness

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `schedule_maintenance`, `repair_machine`, `manage_shop`, `calibrate_equipment`, `refuel` registered |
| Reachable | Pass - M/A/E (maintenance E) |
| Executed | Pass (source) - machinery Night pass runs |
| Effective | Pass (source) - wear, calibration and out-of-service gate work |
| Observable/recoverable | Pass - repair readiness and resume of paused orders |
| Settled/durable | Pass (source) - repairs post once |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Wear updates condition | `src/farmbench/engine/machinery.ts#applyMachineWear` | SV |
| Breakdown hazard is seeded | `#breakdownHazard`, `#rollBreakdown` | SV |
| Repair restores service and resumes persisted orders | `#repairMachine`, `#pausedWorkOrderIdsForMachine` | SV |
| Repair quote splits parts vs labour | `#repairQuoteCents`, `#repairPartsDelayDays`, `#repairDowntimeDays` | SV |
| Cold start risk is priced | `#coldStartFailureRisk`; `#COLD_WEAR_MULTIPLIER`, `#COLD_START_UPSET_PCT` | SV |
| Grounded machines cannot be bound | `#machineGrounded` | SV |
| Shop completion applies the real repair | `src/farmbench/engine/shop.ts#completeRepairJob` | SV |
| Night pass services and resumes | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` | SV |

## Trace

- Tools: maintenance/repair/shop/calibrate/refuel.
- Availability: dealer/yard, cash, parts, bay.
- Handler mutation: condition, readyTick, outOfService.
- Night: machinery system.
- Persisted state: machine fields bounded.
- Observation: service due, delivery notices.
- Ledger/NAV: parts inventory + labour cash.
- Rejection/recovery: full condition, insufficient cash, parts in transit.

## Notes

Calibration matters economically: an overdue combine carries the base rotor loss in the Night copy.
