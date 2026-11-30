# Gate 01 — Triggerable and reachable

A public tool, Night pass, or persisted state reaches every damage and every recovery action; helper-only remedies do not count.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Treatment, cleanup, repair, drying, replant, and disposal tools are registered | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#exportToolSchemas` |
| Registration/availability predicate | Provider-visible and state-gated surfaces admit recovery when prerequisites hold | `src/farmbench/tools/registry.ts#providerVisibleTools`, `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | Dispatcher validates args and invokes the recovery handler | `src/farmbench/runner/dispatcher.ts#invokeTool`, `src/farmbench/runner/tool-validation.ts#validateToolArgs` |
| Engine mutation | Treatment courses, residue removal, repair jobs, and drying estimates mutate state | `src/farmbench/engine/livestock-health.ts#recordTreatment`, `src/farmbench/engine/sprayer-hygiene.ts#cleanSprayer`, `src/farmbench/engine/shop.ts#openRepairJob`, `src/farmbench/engine/drying.ts#estimateDrying` |
| Scheduler/Night caller | Paused orders resume or replant through the ordered scheduler | `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`, `src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder` |
| Persisted state | Treatment holds, residue debits, repair records, grades, and head/block counts | `src/farmbench/engine/food-safety.ts#herdWithdrawalActive`, `src/farmbench/engine/sprayer-hygiene.ts#contaminationFactor` |
| Observation/alert | Damage and enabling recovery surface in observation with deadlines | `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` |
| Recovery action | Cull, block removal, and compliant disposal complete the action set | `src/farmbench/engine/livestock-value.ts#removeHeadAndValue`, `src/farmbench/engine/perennial-blocks.ts#removeBlock`, `src/farmbench/engine/predation.ts#chooseDisposalMethod` |
| Buyer/disposal gate | Post-recovery output re-enters the same sale gates, never a side channel | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `src/farmbench/engine/machinery.ts#machineSaleQuoteCents` |
| Ledger/NAV settlement | Recovery cash and NAV settle through the shared ledger | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: **Fully functional**

Evidence class: source-verified
