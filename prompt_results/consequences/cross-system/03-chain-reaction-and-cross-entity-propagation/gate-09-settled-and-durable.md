# Gate 9 — Settled and durable

**Verdict: Fully functional (source-verified).**

Inventory, cash, receivables, liabilities, standing and NAV post once and survive replay.

## Trace tuple
| Element | Evidence |
|---|---|
| Public tool/action + schema | `sell_product`, `start_work_order`, `end_phase` |
| Registration / availability predicate | `TOOL_REGISTRY` |
| Handler | `invokeToolCore`, `facade.ts#endPhase` |
| Engine mutation | `ledger.ts#postLedgerEntry`; `finance/obligations-night.ts#postUncoveredObligation` |
| Scheduler / Night caller | `runTick` |
| Persisted state | `LedgerState.postings`, `finance.cashCents`, `finance.debtCents`, neighbour standing |
| Observation / alert | `previousDayResult` |
| Recovery action | n/a |
| Buyer / disposal gate | n/a |
| Ledger / NAV settlement | `computeNav`, `forcedLiquidationNav`, `scoreFarmRun` |
| Exact source symbol | `src/farmbench/engine/finance/obligations-night.ts#postUncoveredObligation` |
| Evidence class | source-verified |

## Notes
`postLedgerEntry` is balanced, once-keyed and rejects post-close writes (`ledger.ts:154-181`).
Uncovered obligations post through `postUncoveredObligation` (`obligations-night.ts:289`), and
`computeNav` marks the liability in both holding and forced bases (`scoring.ts:777-985`).
