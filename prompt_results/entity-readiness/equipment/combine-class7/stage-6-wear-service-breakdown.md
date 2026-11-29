# Stage 6 — Wear, service and breakdown — Combine (used class 7)

**Stage verdict: Fully functional (source-verified).** Service at 100 h, 2%+12,000¢ maintenance, breakdown hazard and out-of-service recovery are live.

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| Service due at 100 engine-hours; 2% of value + 12,000¢ | `machinery.ts#machineHoursUntilService:213`, `#machineMaintenanceCostCents:223` | source-verified |
| `breakdownHazard = min(.25, .01+.15×((100−c)/100)×min(1,h/10))`, capped 0.6 with uplift | `machinery.ts#breakdownHazard:266`; Night roll in `machinery-system.ts` | source-verified |
| Breakdown → `outOfService`, ready in 2 d (5 if c<20), pauses bound work orders | `machinery.ts#readyTickAfterDays:923`; `scheduler/machine-capability.ts` | source-verified |
| `schedule_maintenance` is actionable recovery | `tools/registry/machinery-logistics.ts` | source-verified |

## Complete trace
- **Public tool/action:** `schedule_maintenance`, `repair_machine`.
- **Registration/availability:** machinery domain, `M/A/E`, single registration.
- **Handler:** Night hazard roll flips `outOfService`; scheduler skips bound orders until `readyTick`.
- **Engine mutation:** `applyMachineWear` advances hours/condition; maintenance debits ledger once.
- **Scheduler/Night:** `runScheduledMaintenance` at `machinery-system.ts` night pass.
- **Persisted state/invariants:** `lastServiceEngineHours`, `outOfService`, `readyTick` survive tick.
- **Observation/alert:** `infrastructure.machines` publishes `available`, `readyTick`, `enablingTool`.
- **Ledger/NAV:** service cost → `repairs`/`cash`, once per due event.
- **Evidence class:** source-verified.
