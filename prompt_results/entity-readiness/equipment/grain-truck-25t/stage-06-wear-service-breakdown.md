# Stage 06 — Wear, service and breakdown — Grain truck + trailer

**Stage verdict: Fully functional (source-verified).**

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| Service at 100 engine-hours / 500 km; 2% + 12,000¢ | `machinery.ts#machineHoursUntilService:213`, `#machineMaintenanceCostCents:223`; nightly odometer `machinery-system.ts:525` | source-verified |
| `breakdownHazard` min(.25, …), uplift cap 0.6 | `machinery.ts#breakdownHazard:266` | source-verified |
| Breakdown on loaded haul → out-of-service 2 d (5 if c<20), pauses orders | `machinery.ts#readyTickAfterDays:923`; `machine-capability.ts` | source-verified |
| `schedule_maintenance` recovery | `machinery-logistics.ts` | source-verified |

## Complete trace
- **Public tool/action:** `schedule_maintenance`, `repair_machine`.
- **Registration/availability:** machinery domain.
- **Handler:** Night roll sets `outOfService`; scheduler skips bound haul orders.
- **Engine mutation:** hours/km/condition advance; one service ledger post.
- **Scheduler/Night:** `runScheduledMaintenance`; unconditional odometer (`machinery-system.ts:525,1501`).
- **Persisted state/invariants:** `odometerKm`/`lastServiceEngineHours` persist.
- **Observation/alert:** `infrastructure.machines.available`/`readyTick`.
- **Ledger/NAV:** service cost balanced once.
- **Evidence class:** source-verified; odom-drift resolved.
