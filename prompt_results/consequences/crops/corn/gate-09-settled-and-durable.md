# Gate 9 — Settled and durable (`corn`)

Gate verdict: **Pass (settlement primitives) / Partial (year-boundary replay)**

| Trace | Value |
|---|---|
| Public tool/action and schema | Harvest completion, sale, ledger |
| Registration / availability | Completion hooks via `applyCropWorkOrderCompletion` (`crop-completion.ts:1663`) |
| Handler | `applyHarvestCompletion` (`crop-completion-harvest.ts:357`) |
| Engine mutation | Lot creation (`:1551-1557`), stand clear (`:222-239`), history update (`:150-170`) |
| Scheduler/Night caller | `advanceStoredCropQuality`; market Night |
| Persisted state / invariants | Ledger balanced postings; inventory; `assertStateInvariants` |
| Observation / alert | n/a |
| Recovery action | n/a |
| Buyer / disposal gate | Sale ticket |
| Ledger / NAV settlement | `computeNav` includes inventory and receivables and subtracts liabilities (`scoring.ts:565-734`, `:777`, `:1141-1171`); `forcedLiquidationNav` (`:979`) |
| Source symbol | `scoring.ts#computeNav`; `ledger.ts#postLedgerEntry` |
| Evidence class | source-verified |

## Assessment

Cash, inventory and NAV are posted through one ledger authority and NAV includes assets and
liabilities. Duplicate-completion idempotency was not re-probed; that part is partial.
