# Gate 5 — Persistent (irrigation/water)

Field water, soil moisture, burst/overdue debt, right expiry, condition, drought legacy and damaged output survive ticks, phases and year rollover; no silent reset caller was found.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Multi-season deficit/neglect; lay-up across winter; rollover with no reset tool | `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` |
| Registration/availability predicate | Winterization/burst/right states are explicit persisted flags, not clock-derived | `src/farmbench/engine/water-rights.ts#winterisationStatus`, `#burstActive`, `#WATER_RIGHT_EXPIRED_CODE` |
| Handler | Night tick carries water/moisture/burst/right/condition state forward; only paid actions change it | `src/farmbench/engine/water-operations.ts#advanceWaterOpsNight` |
| Engine mutation | Moisture/drought ledgers accumulate; burst/overdue debt appends; wear/odometer accumulate | `src/farmbench/engine/water-rights.ts#totalBurstRepairCostCents`, `src/farmbench/engine/infrastructure-service.ts#infrastructureOverdueDays` |
| Scheduler/Night caller | Rollover advances clocks/phases/years; no caller zeroes field water, moisture, burst debt, right expiry, condition, drought legacy or damaged output | `src/farmbench/engine/tick.ts#runTick` (no reset branch found in traced seams) |
| Persisted state | Field water/moisture, burst/overdue debt, right expiry, pivot/well/pump/water-system condition, drought legacy, contaminated/damaged output | `src/farmbench/engine/water-rights.ts#burstPipeOutcome`, `src/farmbench/engine/water-operations.ts#waterSystemStatus` |
| Observation/alert | Alerts re-fire after rollover from carried state | `src/farmbench/engine/water-rights.ts#winterisationStatus`, `src/farmbench/engine/water-operations.ts#waterOpsAlerts` |
| Recovery action | Only irrigation/winterize/service/burst-repair/well-repair/drainage change persisted damage | `src/farmbench/engine/water-rights.ts#clearBurstFromField` |
| Buyer/disposal gate | Post-rollover crop/asset quotes still read pre-rollover water/damage truth | `src/farmbench/engine/machinery.ts#auctionSettlement` |
| Ledger/NAV settlement | Water/energy/repair/fine liabilities persist across snapshots and rollover; invariants re-checked | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |

Verdict: **Fully functional**

Evidence class: source-verified
