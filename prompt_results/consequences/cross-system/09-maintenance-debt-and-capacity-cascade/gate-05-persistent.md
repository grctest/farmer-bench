# Gate 05 — Persistent

Hours, condition, debt, repair jobs, contamination, and capacity loss survive ticks, phases, and crop-year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Hour persistence | engine hours and odometer survive rollover | src/farmbench/engine/machinery.ts#machineHoursUntilService |
| Condition persistence | condition never silently healed at day 365 | src/farmbench/engine/machinery.ts#machineGrounded |
| Debt persistence | upkeep debt points survive new year | src/farmbench/engine/finance-upkeep.ts#applyUpkeepDeferredAccrual |
| Job persistence | open repair jobs persist with parts delay | src/farmbench/engine/shop.ts#openRepairJob |
| Parts persistence | ordered parts tracked to completion | src/farmbench/engine/shop.ts#orderParts |
| Order persistence | paused orders carry resume conditions | src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision |
| Capacity persistence | capacity recomputed from same fleet facts | src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState |
| NAV persistence | NAV reads same persisted facts | src/farmbench/engine/scoring.ts#computeNav |
| Snapshot persistence | snapshots round-trip persisted state | src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl |
| Invariant check | invariants read same facts in new year | src/farmbench/engine/state/invariants.ts#assertStateInvariants |

Verdict: Pass

Evidence class: source-verified
