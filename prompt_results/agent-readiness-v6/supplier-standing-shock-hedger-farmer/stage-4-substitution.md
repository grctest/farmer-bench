# Stage 4 - Substitution

An alternate product must restore the capped shortfall once and must not mint extra inventory.

## Evidence matrix

| Gate | Result | Evidence | Class |
| --- | --- | --- | --- |
| Exposed | Pass | Quote publishes `substitutes` (`market-input-quote.ts:137`, `:152-156`, `:213`); `substituteUsed` is returned only by the order result (`input-market.ts:1016`), not the quote. | source-verified |
| Reachable | Pass | Any active shock with published substitutes reaches the order path. | source-verified |
| Executed | Pass | `rationedSupplyQuantity` is called with substitutes in `input-market.ts:733-739`, quote `:152-156`, and revalidation `supply-shocks.ts:454-460`. | source-verified |
| Effective | **Fail** | Recovery is a flat 50% added to the rationing allowance (`supply-shocks.ts:221-227`). No alternate product is selected, priced or consumed; the extra quantity is delivered as the scarce product. | source-verified |
| Observable/recoverable | Partial | `substituteUsed` is a boolean only; it does not name the product, quantity or price. | source-verified |
| Settled/durable | **Fail** | The inflated quantity is persisted on the scheduled order (`input-market.ts:906-919`) and delivered as the original product. | source-verified |
| Repeatable/economical | **Fail** | Each shock revalidation can reapply the same flat recovery; nothing debits a substitute stock. | source-verified |

## Trace

- Public tool/schema: input quote and `order_input`.
- Registration/availability: shock-driven; no separate substitute tool.
- Handler: `rationedSupplyQuantity` (`supply-shocks.ts:201`).
- Engine mutation: scheduled order `quantity` and `amountCents` (`input-market.ts:906-919`, `supply-shocks.ts:505-510`).
- Scheduler/Night caller: markets tick system revalidation (`supply-shocks.ts:337-345`).
- Persisted state/invariants: scheduled input order quantity; no substitute inventory record.
- Observation/alert: `substituteUsed` boolean.
- Ledger/NAV: the farm pays for the inflated quantity as if it were the original product (`input-market.ts:812-831`).
- Source symbol: `src/farmbench/engine/supply-shocks.ts#rationedSupplyQuantity`.
- Evidence class: source-verified.

## Stage verdict

**Not functional as product substitution.** SUP-02: the helper inflates the scarce product instead of substituting an alternate. Runtime not re-probed.
