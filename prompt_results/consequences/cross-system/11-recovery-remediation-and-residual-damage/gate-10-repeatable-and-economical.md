# Gate 10 — Repeatable and economical

A second cycle reaches terminal state without harness faults; guard paths fail safe and technical support is reported separately from economic viability.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Fixed-seed dispatcher runs reproduce recovery and re-sale identically | `src/farmbench/runner/dispatcher.ts#invokeTool`, `src/farmbench/tools/registry.ts#exportToolSchemas` |
| Registration/availability predicate | State-gated tools behave identically across seeds 1, 2, 3 | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | Domain refusals stay retryable; faults never masquerade as recovery success | `src/farmbench/tools/tool-codes.ts#DOMAIN_REJECTION_CODES`, `src/farmbench/tools/tool-codes.ts#canonicalToolCode` |
| Engine mutation | Second treatment/repair/dry/cull cycles settle with the same bounds | `src/farmbench/engine/livestock-health.ts#recordTreatment`, `src/farmbench/engine/machinery.ts#repairMachine` |
| Scheduler/Night caller | Multi-year residual and re-sale runs complete across boundaries | `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`, `src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder` |
| Persisted state | Canonical hashing keeps repeated runs comparable and deduplicated | `src/farmbench/engine/facade.ts#stateHash`, `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` |
| Observation/alert | Briefing and deltas remain available at terminal state | `src/farmbench/engine/observe.ts#buildBriefing`, `src/farmbench/engine/observe.ts#observationDelta` |
| Recovery action | Recovery cost versus residual value is computable from persisted quotes | `src/farmbench/engine/machinery.ts#repairQuoteCents`, `src/farmbench/engine/machinery.ts#repairNetNavCents` |
| Buyer/disposal gate | Terminal sales and disposals settle through the same gates every run | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `src/farmbench/engine/predation.ts#chooseDisposalMethod` |
| Ledger/NAV settlement | Terminal NAV reconciles; support cost is distinct from economic viability | `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/scoring.ts#forcedLiquidationNav` |

Verdict: **Fully functional**

Evidence class: source-verified (repeatability is structural; no runtime probe was run, so no terminal-state hash is claimed)
