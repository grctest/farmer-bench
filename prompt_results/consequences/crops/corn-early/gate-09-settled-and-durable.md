# Gate 9 — Settled and durable (`corn_early`)

Gate verdict: **Pass / Partial**

| Trace | Value |
|---|---|
| Public tool/action and schema | Harvest completion, sale, ledger |
| Registration / availability | `applyCropWorkOrderCompletion` (`crop-completion.ts:1663`) |
| Handler | `applyHarvestCompletion` (`crop-completion-harvest.ts:357`) |
| Engine mutation | Lot (keeps `corn_early` product id), stand clear, history (`:150-170`, `:1551-1557`) |
| Scheduler/Night caller | Stored quality; market Night |
| Persisted state / invariants | Ledger + inventory invariants |
| Observation / alert | n/a |
| Recovery action | n/a |
| Buyer / disposal gate | Ticket |
| Ledger / NAV settlement | `computeNav` (`scoring.ts:777`) includes inventory, receivables, liabilities |
| Source symbol | `scoring.ts#computeNav`; `ledger.ts#postLedgerEntry` |
| Evidence class | source-verified |

## Assessment

Identity is retained on the lot while pricing aliases to corn; NAV includes the lot at its settled value.
Duplicate completion/replay was not re-probed.
