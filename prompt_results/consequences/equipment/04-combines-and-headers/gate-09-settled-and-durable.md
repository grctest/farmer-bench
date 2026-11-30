# Gate 09 — settled-and-durable

Settled and durable — inventory removal, cash, receivables, liabilities and NAV post once and survive snapshots, replay and year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Harvest completion + Night hooks + replay-safe settlement | `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` |
| Registration/availability predicate | `hasCombineLossApplied` + deterministic lot ids block duplicate loss/dockage | `src/farmbench/engine/harvest.ts#hasCombineLossApplied` |
| Handler | `postHarvestLedger` posts lot/fuel/repair/drying/sales entries once | `src/farmbench/engine/crop-completion-harvest.ts#postHarvestLedger` |
| Engine mutation | Lot creation/removal, receivables, liabilities, NAV inputs | settlement mutations |
| Scheduler/Night caller | Dual completion/Night hook paths converge idempotently | hook convergence |
| Persisted state | Ledger + lots + receivables survive snapshots/replay/year rollover | durable state |
| Observation/alert | Settlement memos reference lot/order ids | settlement trace |
| Recovery action | No double recovery postings on retry | idempotent recovery |
| Buyer/disposal gate | Sold lots removed exactly once | once-only removal |
| Ledger/NAV settlement | `postLedgerEntry` + `computeNav`/`scoreFarmRun` durable | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`; `#scoreFarmRun` |

Verdict: Fully functional

Evidence class: source-verified
