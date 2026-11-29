# Stage 06 — Wear, service and breakdown — Second grain truck

**Stage verdict: Fully functional (source-verified).** Faults stay on the named unit.

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| Service at 100 h / 500 km per ID; 2% + 12,000¢ | `machinery.ts:213,223`; `machinery-system.ts:525,1501` | source-verified |
| `breakdownHazard` min(.25, …), cap 0.6 | `machinery.ts#breakdownHazard:266` | source-verified |
| Out-of-service 2 d (5 if c<20) on that unit alone; pauses only its orders | `machinery.ts#readyTickAfterDays:923`; `machine-capability.ts` | source-verified |

## Complete trace
- **Public tool/action:** `schedule_maintenance`, `repair_machine` with second-truck ID.
- **Registration/availability:** machinery domain; keyed by machineId.
- **Handler:** Night roll sets `outOfService` on one unit only.
- **Engine mutation:** hours/km/condition per unit; one service ledger post.
- **Scheduler/Night:** `runScheduledMaintenance`; unconditional odometer.
- **Persisted state/invariants:** per-unit `lastServiceEngineHours`/`readyTick`; first truck stays productive.
- **Observation/alert:** `infrastructure.machines.available`/`readyTick` per unit.
- **Ledger/NAV:** service cost balanced once.
- **Evidence class:** source-verified.
