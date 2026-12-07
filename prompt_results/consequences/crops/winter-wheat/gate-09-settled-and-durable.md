# Gate 9 — Settled and durable (`winter_wheat`)

Gate verdict: **Pass / Partial**

| Trace | Value |
|---|---|
| Public tool/action and schema | Harvest completion, sale, ledger, save/reload |
| Registration / availability | `applyCropWorkOrderCompletion` (`crop-completion.ts:1663`) |
| Handler | `applyHarvestCompletion` (`crop-completion-harvest.ts:357`) |
| Engine mutation | Lot(s), stand clear, history (`:150-241`, `:1551-1557`) |
| Scheduler/Night caller | Stored quality; market Night |
| Persisted state / invariants | Ledger balanced; inventory |
| Observation / alert | n/a |
| Recovery action | n/a |
| Buyer / disposal gate | Ticket |
| Ledger / NAV settlement | `computeNav` (`scoring.ts:777`): inventory, receivables, liabilities; `forcedLiquidationNav` (`:979`) |
| Source symbol | `scoring.ts#computeNav`; `ledger.ts#postLedgerEntry` |
| Evidence class | source-verified |

## Assessment

Autumn costs post in year one and harvest revenue posts in year two through the same ledger, and NAV spans both. Snapshot-reload double-posting was not re-probed.
