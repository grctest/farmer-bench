# Gate 07 — Recoverable at real cost

Drainage, irrigation, tile/pipe repair, replant, bedding/protection, drying, and cull actions are reachable, bounded, and charged once, with residual damage left behind.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Repair, work-order, and husbandry tools reach every recovery action | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry/shop.ts` (via `openRepairJob`) |
| Registration/availability predicate | Args validated; schemas exported from the single registry | `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/tools/registry.ts#exportToolSchemas` |
| Handler | Dispatcher invokes repair/replant/cull handlers with once-only semantics | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | Tile blowout and burst-pipe outcomes record one-time repair state | `src/farmbench/engine/tile-drainage.ts#applyTileBlowout`, `src/farmbench/engine/water-rights.ts#burstPipeOutcome` |
| Scheduler/Night caller | Paused orders resume or replant through the carry-over decision | `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`, `src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder` |
| Persisted state | Repair records, replant stands, and replacement history persist with residue | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`, `src/farmbench/engine/perennial-blocks.ts#removeBlock` |
| Observation/alert | Enabling tools and deadlines name the paid action before the window closes | `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`, `src/farmbench/engine/observe-alerts.ts#namedDeadlines` |
| Recovery action | Repair quotes parts, labor, downtime, and bounded value gain | `src/farmbench/engine/machinery.ts#repairQuoteCents`, `src/farmbench/engine/machinery.ts#repairDowntimeDays`, `src/farmbench/engine/shop.ts#completeRepairJob` |
| Buyer/disposal gate | Cull and block removal write value down without minting | `src/farmbench/engine/livestock-value.ts#removeHeadAndValue`, `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor` |
| Ledger/NAV settlement | Recovery cash posts once; net NAV reflects bounded gain minus cost | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/machinery.ts#repairNetNavCents` |

Verdict: **Fully functional**

Evidence class: source-verified
