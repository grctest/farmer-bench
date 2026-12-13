# Gate 4 — Propagating

A failure reaches the paired machine, queued work, fields, crops, crew, contractors, fuel and shared capacity through real callers. Evidence class: **source-verified**.

| Source | Spread | Real caller | Persisted evidence |
|---|---|---|---|
| Power unit breaks | its implement order pauses too | `machinery-system.ts:561-578` (`brokenUnit` checks both ids) | order `paused_operator`, machine `outOfService` |
| Implement breaks | the tractor order pauses | same block | same |
| Grounded machine | active order pauses even if it was serviceable at activation | `machinery-system.ts:347-355, 549-560` | `MACHINE_GROUNDED` notice |
| One machine down | one fewer schedulable slot; other enterprises starve | `capacityResourcesForState` excludes unserviceable units; `createSchedulerSystem` dispatches against the same budget | `get_action_capacity` readout |
| Parts delay | repair window extends; work pushed to a second unit or contractor | `repairDowntimeDays` + `readyTick`; `hire_contractor`/custom hire replacement quote |
| Missed window | field/crop loss persists after repair | paused order past agronomic window; stand stage/health |
| Deferred upkeep | higher breakdown uplift through `machineryNeglectUpliftWithLedger` and charged `repairs`/cash | `machinery-system.ts:446-449`; `finance-upkeep.ts` |
| Second unit takes the work | it wears faster | `applyMachineWear` on the actually working machine |
| Collateral / NAV | lower condition lowers resale and borrowing base | `withRecomputedResale`, `machineSaleQuoteCents`, `eligibleCollateralCents` |

The coupling is real state, not a notice: a broken machine is excluded from the serviceable fleet and its order moves to `paused_operator`; a repaired machine resumes exactly the persisted list.

## Verdict

Gate 4 passes.
