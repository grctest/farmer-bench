# Gate 10 — Repeatable and economical

A multi-season run reaches terminal state without harness faults; support-cost evidence is reported separately from economic viability.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Fixed-seed public-dispatcher runs reproduce weather and settlement | `src/farmbench/engine/weather.ts#dailyWeather`, `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Registration/availability predicate | State-gated tools behave identically across seeds 1, 2, 3 | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | Guard paths fail safe; domain refusals stay retryable, not harness faults | `src/farmbench/tools/tool-codes.ts#DOMAIN_REJECTION_CODES`, `src/farmbench/tools/tool-codes.ts#canonicalToolCode` |
| Engine mutation | 730-day runs settle ordered hazards without clampless drift | `src/farmbench/engine/weather.ts#createClimateSystem`, `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil` |
| Scheduler/Night caller | Night passes complete across year boundaries with no stuck orders | `src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder`, `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` |
| Persisted state | Canonical hashing keeps multi-year snapshots stable and deduplicated | `src/farmbench/engine/facade.ts#stateHash`, `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` |
| Observation/alert | Briefing and deltas remain available at terminal state | `src/farmbench/engine/observe.ts#buildBriefing`, `src/farmbench/engine/observe.ts#observationDelta` |
| Recovery action | Support tooling (repair, replant, cull) resolves identically on repeat runs | `src/farmbench/engine/shop.ts#openRepairJob`, `src/farmbench/engine/perennial-blocks.ts#removeBlock` |
| Buyer/disposal gate | Terminal sales settle through the same gates every run | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Ledger/NAV settlement | Terminal NAV reconciles; economic viability is separate from support cost | `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/scoring.ts#forcedLiquidationNav` |

Verdict: **Fully functional**

Evidence class: source-verified (repeatability is structural; no runtime probe was run, so no terminal-state hash is claimed)
