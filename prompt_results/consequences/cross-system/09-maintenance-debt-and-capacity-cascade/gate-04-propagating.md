# Gate 4 - Propagating

**Verdict: PASS**

- Evidence class: source-verified.
- Machine failure reaches shared capacity: `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` derives machine slots from the delivered, serviceable fleet; `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` dispatches against it; `src/farmbench/engine/scheduler/work-orders.ts#selectNextQueuedOrder`/`#preemptForHigherPriority` order work.
- Paused orders carry on absolute days: `src/farmbench/engine/scheduler/carry-over.ts#pausedDays`; cancel path `#cancelParityKindForOrder`, `#isPausableCancelKind`, `#autoResumeDecision`.
- Repair resumes the specific orders it paused: `src/farmbench/engine/machinery-system.ts` completion pass via `src/farmbench/engine/machinery.ts#repairResumeWorkOrderIds`/`#pausedWorkOrderIdsForMachine` (committed-artifact, `lat.md/machinery-labor.md`).
- Missed window reaches the field: `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`; planting fitness `src/farmbench/engine/timing-curves.ts#finalPlantingCoverage`.
- Debt reaches cash/NAV through `src/farmbench/engine/ledger.ts#postLedgerEntry`.
