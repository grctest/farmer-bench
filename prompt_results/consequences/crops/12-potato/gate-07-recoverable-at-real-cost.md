# Gate 07 — Recoverable at real cost (potato)

Gate statement: replant, spray, careful re-dig, re-cure, sort and diversion are reachable, bounded and charged once without free full-value restoration.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Recovery tools registered | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | Lot/stand-state gated | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | Dispatcher charges once | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | Replant economics bounded; cure outcome bounded | `src/farmbench/engine/timing-curves.ts#replantEconomics`, `src/farmbench/engine/crop-quality.ts#potatoCureOutcome` |
| Scheduler/Night caller | Holding window advances; cure completes once | `src/farmbench/engine/crop-quality.ts#rootHoldingWindowStatus` |
| Persisted state | Storability improves one step; rot stays lost | Lot state |
| Observation/alert | Post-recovery holding readout | `src/farmbench/engine/crop-quality.ts#rootHoldingAlerts` |
| Recovery action | Re-cure/sort/cool-cell/cull at labour/cellar cost | Sort/diversion path |
| Buyer/disposal gate | Best lawful outcome is No.2/fallback, never restored No.1 | `src/farmbench/engine/market-sale-paths.ts#GRADE_DISCOUNTS`, `#contractFallbackPriceCents` |
| Ledger/NAV settlement | Fee posts once | `src/farmbench/engine/ledger.ts#postLedgerEntry` |
| Gap | Bruise reversibility bound not explicit | MISSING — bruise irreversibility marker |

Verdict: Partially functional
Evidence class: source-verified
