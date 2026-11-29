# Stage 06 — Wear, service and breakdown — Milking parlor

**Stage verdict: Fully functional (source-verified).**

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| Service at 100 h / 500 km; 2% + 12,000¢ | `machinery.ts:213,223` | source-verified |
| `breakdownHazard` min(.25, …), cap 0.6 | `machinery.ts#breakdownHazard:266` | source-verified |
| `machineWorkRateFactor`/grounding caps real milking throughput | `machinery.ts:286`, `#machineGrounded:578`; `registry-livestock.ts:1124` | source-verified |

## Complete trace
- **Public tool/action:** `schedule_maintenance`, `repair_machine`.
- **Registration/availability:** machinery domain; parlor condition gate at `registry-livestock.ts:1124`.
- **Handler:** Night roll sets `outOfService`; collect refuses a grounded/broken parlor.
- **Engine mutation:** `applyMachineWear` at collect (`:1485-1512`); one service post.
- **Scheduler/Night:** `runScheduledMaintenance`.
- **Persisted state/invariants:** `lastServiceEngineHours`/`readyTick`/`linerHours` persist.
- **Observation/alert:** `infrastructure.machines.available`/`readyTick`.
- **Ledger/NAV:** service/repair balanced once.
- **Evidence class:** source-verified.
