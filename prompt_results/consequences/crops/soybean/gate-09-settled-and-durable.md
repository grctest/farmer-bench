# Gate 9 — Settled and durable (`soybean`)

Gate verdict: **Pass / Partial**

| Trace | Value |
|---|---|
| Public tool/action and schema | Harvest completion, sale, ledger |
| Registration / availability | `applyCropWorkOrderCompletion` (`crop-completion.ts:1663`) |
| Handler | `applyHarvestCompletion` (`crop-completion-harvest.ts:357`) |
| Engine mutation | Lot, stand clear, history (`:150-241`, `:1551-1557`), soil N credit (`:625-641`) |
| Scheduler/Night caller | Stored quality; market Night |
| Persisted state / invariants | Ledger balanced; soil N split nitrate/ammonium (`:626-639`) |
| Observation / alert | n/a |
| Recovery action | n/a |
| Buyer / disposal gate | Ticket |
| Ledger / NAV settlement | `computeNav` (`scoring.ts:777`) includes inventory, receivables, liabilities |
| Source symbol | `scoring.ts#computeNav`; `ledger.ts#postLedgerEntry` |
| Evidence class | source-verified |

## Assessment

The N credit is a soil-pool mutation (not a ledger line), split so the nitrate+ammonium invariant
holds. Cash/inventory/NAV settle through the ledger. Duplicate/replay was not re-probed.
