# Gate 5 — Persistent (loaders/attachments)

Wear, service/fuel debt, asset condition and failure flags, crop damage and liabilities survive ticks, phases and the crop-year boundary; no silent reset caller was found in the traced seams.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Multi-day construct programs; lay-up across seasons; year-boundary rollover with no reset tool | `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry` (ordinal persistence analogue), `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` |
| Registration/availability predicate | Lay-up is year-scoped and explicit; service clocks are monotonic counters | `src/farmbench/engine/machinery-system.ts#applyMachineLayUp`, `src/farmbench/engine/machinery.ts#machineHoursUntilService` |
| Handler | Night tick carries `MachineState` forward; only paid actions mutate condition/hours/fuel | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` |
| Engine mutation | `applyMachineWear` / `applyMachineOdometer` accumulate; `advanceInfrastructureNight` carries asset flags | `src/farmbench/engine/machinery-system.ts#applyMachineOdometer`, `src/farmbench/engine/infrastructure-assets.ts#advanceInfrastructureNight` |
| Scheduler/Night caller | Rollover advances clocks and phases; no caller zeroes wear, hours, debt, asset flags or defect liabilities | `src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder` (no reset branch found) |
| Persisted state | Condition, engine hours, odometer, fuel debt, overdue days, asset condition/failure flags, `lastConstruct*` stamps, compaction legacy, liabilities | `src/farmbench/engine/machinery.ts#machineServiceOverdue`, `src/farmbench/engine/infrastructure-assets.ts#failedInfrastructureCount` |
| Observation/alert | Overdue/grounded/defect alerts re-fire after rollover from the same persisted seam | `src/farmbench/engine/observe-alerts.ts` |
| Recovery action | Only service/repair/rework/inspect change persisted damage; nothing heals by clock advance | `src/farmbench/engine/machinery.ts#repairMachine`, `src/farmbench/engine/infrastructure-assets.ts#repairInfrastructureAsset` |
| Buyer/disposal gate | Post-rollover quotes still read pre-rollover condition and history | `src/farmbench/engine/machinery.ts#resaleValueAtCondition`, `#auctionSettlement` |
| Ledger/NAV settlement | Liabilities and receivables persist across snapshots and rollover; invariants re-checked | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |

No silent-reset, healing-on-repair-to-100 laundering, or year-boundary laundering caller was found in the traced seams.

Verdict: **Fully functional**

Evidence class: source-verified
