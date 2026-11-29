# Stage 06 — Wear, service and breakdown — TMR mixer wagon

**Stage verdict: Fully functional (source-verified).**

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| Service at 100 h / 500 km; 2% + 12,000¢ | `machinery.ts:213,223` | source-verified |
| `breakdownHazard` min(.25, …), cap 0.6 | `machinery.ts#breakdownHazard:266` | source-verified |
| `machineWorkRateFactor` (1 ≥70, 0.8–0.9 at 40–69, grounded <40) slows/stops work | `machinery.ts:286`, `#machineGrounded:578`, `GROUNDED_CONDITION:509` | source-verified |

## Complete trace
- **Public tool/action:** `schedule_maintenance`, `repair_machine`.
- **Registration/availability:** machinery domain.
- **Handler:** Night roll sets `outOfService`; mix refuses a broken wagon.
- **Engine mutation:** `applyMachineWear` in `mixTmr:985`; one service post.
- **Scheduler/Night:** `runScheduledMaintenance`.
- **Persisted state/invariants:** `lastServiceEngineHours`/`readyTick` persist.
- **Observation/alert:** `infrastructure.machines.available`/`readyTick`.
- **Ledger/NAV:** service/repair balanced once.
- **Evidence class:** source-verified.
