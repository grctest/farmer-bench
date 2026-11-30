# Gate 07 — Recoverable at real cost (barley)

Gate statement: re-drying, aeration, reconditioning, regrading and diversion are reachable, bounded and charged once without free premium restoration.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Dry, aerate, sell-to-feed tools registered | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | Phase and lot-state gated | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | Dispatcher charges once | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | Dryer batch hours/fuel bounded; aeration toward equilibrium | `src/farmbench/engine/drying.ts#planDryerBatch`, `#aerateGrainLot` |
| Scheduler/Night caller | Wet clock clears only when dry | `src/farmbench/engine/drying.ts#clearWetClockIfDry` |
| Persisted state | Moisture improves; shrink lost; grade at best feed | `src/farmbench/engine/drying.ts#dryGrainLot` |
| Observation/alert | Post-recovery readout shows residual risk | `src/farmbench/engine/drying.ts#grainStorageRiskReadout` |
| Recovery action | Re-dry/aerate/regrade to feed, contract fallback | `src/farmbench/engine/market-sale-paths.ts#contractFallbackPriceCents`, `src/farmbench/engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR` |
| Buyer/disposal gate | Feed price, never restored malting premium | `src/farmbench/engine/market-sale-paths.ts#MALTING_FEED_DISCOUNT_CENTS_PER_BU`, `#MALTING_PREMIUM_CENTS_PER_BU` |
| Ledger/NAV settlement | Fuel/fee/freight post once | `src/farmbench/engine/ledger.ts#postLedgerEntry` |
| Gap | Germination loss irreversible but no explicit non-recoverable flag | MISSING — germination-loss irreversibility marker |

Verdict: Partially functional
Evidence class: source-verified
