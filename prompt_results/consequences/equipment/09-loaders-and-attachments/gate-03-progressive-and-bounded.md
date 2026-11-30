# Gate 3 — Progressive and bounded (loaders/attachments)

Wear, fuel, breakdown, defect condition, compaction and debt worsen with elapsed time and use under explicit clamps and integer settlement; no instant arbitrary reset was found in the traced seams.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Repeated construct orders; deferred `schedule_maintenance`; deferred refuel; storm exposure across ticks | `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`, `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` |
| Registration/availability predicate | `machineHoursUntilService` / `machineServiceOverdue` clocks; `GROUNDED_CONDITION` floor | `src/farmbench/engine/machinery.ts#machineHoursUntilService`, `#machineServiceOverdue`, `#GROUNDED_CONDITION` |
| Handler | Per-tick fleet pass accumulates wear/fuel/cold/neglect | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` |
| Engine mutation | `applyMachineWear` with `weatherWearMultiplier` and `machineryNeglectUpliftPct`; `breakdownHazard` rising in neglect; `machineWorkRateFactor` degrading to 0 at grounding | `src/farmbench/engine/machinery.ts#applyMachineWear`, `#weatherWearMultiplier`, `#breakdownHazard`, `#machineryNeglectUpliftPct`, `#machineWorkRateFactor` |
| Scheduler/Night caller | Night applies cold exposure loss and storm damage per event; infrastructure night pass degrades unrepaired assets | `src/farmbench/engine/machinery.ts#machineColdExposureLossPct`, `src/farmbench/engine/infrastructure-assets.ts#advanceInfrastructureNight` |
| Persisted state | Condition clamped (0..100 scale, grounded floor); fuel reserve floor `FUEL_TANK_RESERVE_L`; cents-integer repair quotes | `src/farmbench/engine/machinery.ts#FUEL_TANK_RESERVE_L`, `#repairQuoteCents` |
| Observation/alert | Overdue/grounded/breakdown-risk alerts escalate before stranding | `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/engine/machinery.ts#coldStartFailureRisk` |
| Recovery action | Service resets the overdue clock; repair restores bounded condition at quoted parts+downtime | `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance`, `src/farmbench/engine/machinery.ts#repairMachine` |
| Buyer/disposal gate | Progressive condition loss flows directly into lower quotes | `src/farmbench/engine/machinery.ts#resaleValueAtCondition` |
| Ledger/NAV settlement | Fuel burn, repair, downtime and violation costs post in integer cents without compounding | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav` |

MISSING — overload/misuse-magnitude scaling (no verified multiplier converts overload hours into extra wear/liability); repeated wrong-attachment use degrades only at the normal rate. Recorded as F-L1/F-L2.

Verdict: **Partially functional**

Evidence class: source-verified
