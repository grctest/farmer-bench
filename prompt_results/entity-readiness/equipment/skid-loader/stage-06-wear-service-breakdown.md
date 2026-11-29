# Stage 06 — Wear, service and breakdown — Skid loader

**Stage verdict: Fully functional (source-verified).**

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| Service at 100 h / 500 km; 2% + 12,000¢ | `machinery.ts:213,223`; `machinery-system.ts:525` | source-verified |
| `breakdownHazard` min(.25, …), cap 0.6 | `machinery.ts#breakdownHazard:266` | source-verified |
| Breakdown mid-construction → out-of-service 2 d (5 if c<20), pauses orders | `machinery.ts#readyTickAfterDays:923`; `machine-capability.ts` | source-verified |

## Complete trace
- **Public tool/action:** `schedule_maintenance`, `repair_machine`.
- **Registration/availability:** machinery domain.
- **Handler:** Night roll sets `outOfService`; bound orders paused.
- **Engine mutation:** hours/condition advance; one service post.
- **Scheduler/Night:** `runScheduledMaintenance`.
- **Persisted state/invariants:** service/ready stamps persist.
- **Observation/alert:** `infrastructure.machines.available`/`readyTick`.
- **Ledger/NAV:** service cost balanced once.
- **Evidence class:** source-verified.
