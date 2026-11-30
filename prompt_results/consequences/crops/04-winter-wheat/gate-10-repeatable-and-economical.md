# Gate 10 — Repeatable and economical (winter wheat)

A second cross-year season terminates without harness faults; guard paths fail safely and support cost is separate from viability.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | A second autumn plant → year-two harvest cycle reuses the same registry verbs and schemas; no new tooling is required. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#exportToolSchemas` |
| Registration/availability predicate | Guard paths (`OUTSIDE_HARVEST_WINDOW` with `requiredHorizonDays`, `isBoundWorkOrder`) fail closed with `enablingTool: end_day` instead of crashing. | `src/farmbench/tools/registry-work-order-harvest.ts#requiredHarvestHorizonDays` |
| Handler | `invokeTool` idempotency keys prevent double completion across seasons; reflection retry reuses order keys. | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | Stubble/residue, `rotationPathogenPressure` (preceding wheat raises pressure on the next crop), seedbank and compaction carry into the following season as real coupling, not harness state. | `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`, `src/farmbench/engine/soil.ts#advanceWeedSeedbank` |
| Scheduler/Night caller | `createSchedulerSystem` + `runTick` terminate a 730-day run; the 365-day guard explains exactly why a short run cannot finish wheat. | `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`, `src/farmbench/engine/tick.ts#runTick` |
| Persisted state | Season-two state starts from season-one residue/history; no silent reset is coded at any boundary. | `src/farmbench/engine/phenology.ts#advanceCropStandTick` |
| Observation/alert | Guard rejections include the reason and the enabling tool, so the agent can extend the horizon instead of editing state. | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Support cost (replant/spray/drying labor + inputs) is charged separately from viability math; recovery never mints yield. | `src/farmbench/engine/timing-curves.ts#replantEconomics` |
| Buyer/disposal gate | Season-two lots settle through the same `settledLotPriceCents` → `buildSettlementTicket` path; no season-two bypass exists. | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Ledger/NAV settlement | `scoreFarmRun` + `computeNav` score the terminal state; MISSING — economic viability is externally calibrated and no profitable wheat reference is committed, so repeatable ≠ profitable here. | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Partially functional
Evidence class: source-verified + committed-artifact
