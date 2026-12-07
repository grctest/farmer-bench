# Gate 9 — Settled and durable (`oats`)

Gate verdict: **Pass / Partial**

| Trace | Value |
|---|---|
| Public tool/action and schema | Harvest completion, sale, ledger |
| Registration / availability | `applyCropWorkOrderCompletion` (`crop-completion.ts:1663`) |
| Handler | `applyHarvestCompletion` (`crop-completion-harvest.ts:357`) |
| Engine mutation | Grain lot + straw lot, stand clear, history (`:150-241`, `:1520-1557`) |
| Scheduler/Night caller | Stored quality; market Night |
| Persisted state / invariants | Ledger balanced; inventory |
| Observation / alert | n/a |
| Recovery action | n/a |
| Buyer / disposal gate | Ticket |
| Ledger / NAV settlement | `computeNav` (`scoring.ts:777`) includes inventory, receivables, liabilities |
| Source symbol | `scoring.ts#computeNav`; `ledger.ts#postLedgerEntry` |
| Evidence class | source-verified |

## Assessment

Seed bushels, inputs, drying, grain and straw inventory settle through the ledger, and NAV includes them. Duplicate-completion/replay was not re-probed.
