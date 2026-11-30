# Gate 10 — Repeatable and economical (oats)

A second season terminates without harness faults; guard paths fail safely and support cost is separate from viability.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | A second Mar–Apr plant → Jul harvest cycle reuses the same registry verbs and schemas; no new tooling required. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#exportToolSchemas` |
| Registration/availability predicate | Guards (`OUTSIDE_HARVEST_WINDOW`, `isBoundWorkOrder`, `binEntryAllowed`) fail closed with reasons and enabling tools instead of crashing. | `src/farmbench/tools/registry-work-order-harvest.ts#requiredHarvestHorizonDays`, `src/farmbench/engine/drying.ts#binEntryAllowed` |
| Handler | `invokeTool` idempotency keys prevent double completion across seasons; reflection retry reuses order keys. | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | Stubble/residue, `rotationPathogenPressure`, seedbank and compaction carry into the following season as real coupling, not harness state. | `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`, `src/farmbench/engine/soil.ts#advanceWeedSeedbank` |
| Scheduler/Night caller | `createSchedulerSystem` + `runTick` terminate a second 365-day season; no boundary reset is coded. | `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`, `src/farmbench/engine/tick.ts#runTick` |
| Persisted state | Season-two state starts from season-one residue/history; failed stands do not self-clear. | `src/farmbench/engine/phenology.ts#advanceCropStandTick` |
| Observation/alert | Guard rejections include reason + enabling tool, so the agent can correct the plan instead of editing state. | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Support cost (replant bushels, spray, drying labor + inputs) is charged separately from viability math; recovery never mints yield. | `src/farmbench/engine/timing-curves.ts#replantEconomics` |
| Buyer/disposal gate | Season-two lots settle through the same `settledLotPriceCents` → `buildSettlementTicket` path; no season-two bypass exists. | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Ledger/NAV settlement | `scoreFarmRun` + `computeNav` score the terminal state; MISSING — economic viability is externally calibrated and no profitable oats reference is committed, so repeatable ≠ profitable here. | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Partially functional
Evidence class: source-verified + committed-artifact
