# Gate 5 — Persistent (feed/milking)

Condition, engine hours, service debt, herd health, SCC, contamination, spoilage, temperature history, feed hazard, withdrawal and damaged output survive ticks, phases and the crop-year boundary; no silent healing caller was found.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Multi-day neglect; lay-up across seasons; rollover with no healing tool | `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` |
| Registration/availability predicate | Lay-up is year-scoped and explicit; health/SCC have no clock-heal branch in traced writers | `src/farmbench/engine/herd-health-programme.ts#recordHealthTaskOutcome` |
| Handler | Night tick carries herd/tank/machine state forward; only paid actions improve it | `src/farmbench/engine/livestock-tick.ts#dairyTankTick`, `src/farmbench/engine/machinery-system.ts#createMachinerySystem` |
| Engine mutation | Wear/odometer accumulate; SCC/temperature/spoilage histories append; hazard flags persist | `src/farmbench/engine/machinery-system.ts#applyMachineOdometer`, `src/farmbench/engine/dairy-operations.ts#nextTankTempC` |
| Scheduler/Night caller | Rollover advances clocks/phases; no caller zeroes health, SCC, contamination, spoilage, temperature history, wear, hours or debt | `src/farmbench/engine/tick.ts#runTick` (no reset branch found in traced seams) |
| Persisted state | Machine condition/hours/debt; herd health/SCC/contamination; feed hazard/withdrawal; tank history; damaged output lots | `src/farmbench/engine/livestock-ration.ts#FEED_HAZARD_CODES`, `src/farmbench/engine/dairy-operations.ts#tankDumpNotice` |
| Observation/alert | Alerts re-fire after rollover from carried state | `src/farmbench/engine/dairy-operations.ts#bulkTankObservation` |
| Recovery action | Only service/repair/health-work/cleanout/cooler-repair change persisted damage | `src/farmbench/engine/machinery.ts#repairMachine` |
| Buyer/disposal gate | Post-rollover grade/quotes still read pre-rollover health/SCC/condition | `src/farmbench/engine/dairy-operations.ts#milkGrade`, `src/farmbench/engine/machinery.ts#auctionSettlement` |
| Ledger/NAV settlement | Liabilities/receivables persist across snapshots and rollover; invariants re-checked | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |

Lay-up does not mint a phantom next-season slot (year-scoped by design). No silent-reset or herd-replacement laundering caller was found in the traced seams.

Verdict: **Fully functional**

Evidence class: source-verified
