# Gate 01 — Triggerable and reachable

Gate 1 requires that a public tool or Night path can create a late-season failure that the boundary could erase.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Late-season weed, compaction, pruning, obligation, disease and buyer actions are reachable | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration | Provider-visible tools and availability predicates gate year-end actions | `src/farmbench/tools/registry.ts#providerVisibleTools` |
| Handler | Field, perennial, herd, finance and standing handlers stamp legacy | `src/farmbench/engine/agronomy.ts#advanceWeedSeedbank` |
| Engine mutation | Legacy fields mutate persisted state with cause | `src/farmbench/engine/state/field-state.ts#FieldState` |
| Scheduler/Night | Night sweeps age seedbank, carryover, compaction, debt and collections | `src/farmbench/engine/finance/obligations-night.ts#postUncoveredObligation` |
| Persisted state | Legacy stamps persist with year/day identity | `src/farmbench/engine/state/record-state.ts#NoticeState.yearIndex` |
| Observation | New-year observation surfaces carried cause and enabling tool | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery | Rip, prune, repay, treat and cleanout actions are registered | `src/farmbench/engine/soil-grading.ts#deepCompactionCarryover` |
| Buyer gate | Next-year buyers read carried grade, hold and standing | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` |
| Ledger/NAV | Payables, receivables, fines and NAV settle once | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Pass

Evidence class: source-verified
