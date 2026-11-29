# Stage 06 — Wear, service and breakdown — Irrigation pivot

**Stage verdict: Fully functional (source-verified).**

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| Service at 100 h / 500 km where hours accrue; 2% + 12,000¢ | `machinery.ts:213,223` | source-verified |
| `breakdownHazard` min(.25, …), cap 0.6 | `machinery.ts#breakdownHazard:266` | source-verified |
| Breakdown in dry spell → out-of-service 2 d (5 if c<20), pauses orders | `machinery.ts#readyTickAfterDays:923`; `machine-capability.ts` | source-verified |
| Burst pipe blocks irrigation until repaired | `water-rights.ts#pipeBurstIrrigationGate:373-385` | source-verified |

## Complete trace
- **Public tool/action:** `schedule_maintenance`, `repair_machine`, `repair_burst_pipe`.
- **Registration/availability:** machinery domain; burst gate from persisted field stamp.
- **Handler:** Night roll sets `outOfService`; burst gate refuses irrigation with enabling tool.
- **Engine mutation:** hours/condition advance; one service/repair ledger post.
- **Scheduler/Night:** `runScheduledMaintenance`; burst deadline at Night.
- **Persisted state/invariants:** `burstUntilDay`/`burstCostPosted` persist, no double charge.
- **Observation/alert:** `infrastructure.machines.available`; burst notices.
- **Ledger/NAV:** service/repair balanced once.
- **Evidence class:** source-verified.
