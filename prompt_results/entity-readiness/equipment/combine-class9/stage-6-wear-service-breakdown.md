# Stage 6 — Wear, service and breakdown — Combine (class 9)

**Stage verdict: Fully functional (source-verified).** 35-day replacement lead raises stakes; recovery still live.

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| Service at 100 h; 2% + 12,000¢ | `machinery.ts#machineHoursUntilService:213`, `#machineMaintenanceCostCents:223` | source-verified |
| `breakdownHazard` min(.25, …), Night uplift cap 0.6 | `machinery.ts#breakdownHazard:266`; Night roll | source-verified |
| Out-of-service ready 2 d (5 if c<20); bound orders paused | `machinery.ts#readyTickAfterDays:923`; `machine-capability.ts` | source-verified |
| `schedule_maintenance` recovery | `machinery-logistics.ts` | source-verified |

## Complete trace
- **Public tool/action:** `schedule_maintenance`, `repair_machine`.
- **Registration/availability:** machinery domain, single entries.
- **Handler:** Night roll sets `outOfService`; scheduler skips bound orders.
- **Engine mutation:** hours/condition advance; service debits ledger once.
- **Scheduler/Night:** `runScheduledMaintenance` night pass.
- **Persisted state/invariants:** `lastServiceEngineHours`, `readyTick` persist.
- **Observation/alert:** `infrastructure.machines.available`/`readyTick`/`enablingTool`.
- **Ledger/NAV:** service cost balanced once.
- **Evidence class:** source-verified.
