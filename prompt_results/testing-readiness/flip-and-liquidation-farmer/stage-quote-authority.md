# Stage: quote authority

Design intent: `lat.md/events-markets.md#Markets and prices` says the engine quote is the price authority. The prompt asks that the final sale uses the engine quote, not a caller price.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | sale tools call `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:474`). |
| Reachable | Yes | every spot/direct sale. |
| Executed | Yes | price resolution precedes the settlement ticket. |
| Effective | Yes | the graded market quote is authoritative; the lot's settled value can only reduce payable cash (`:466-476`). |
| Observable/recoverable | Yes | `SettledLotPrice.source` is `'lot-value'` or `'market-grade'` with a refusal reason (`:450-460`). |
| Settled/durable | Yes | the resolved price is what the sale posts. |
| Repeatable/economical | Yes | deterministic. |

## Per-stage trace

- **Quality truth:** persisted DON, germination, bruise and moisture override a caller grade label (`market-sale-paths.ts:483-521`).
- **Refusal matrix:** crop-specific refusals are evaluated before a ticket is built (`:522-540`).
- **Price:** engine quote versus lot value, with the lower payable; neither is caller-set (`:466-476`, `:540-560`).
- **Caller args:** sale handlers echo ignored price arguments rather than using them (see `ignoredArgs` in `src/farmbench/tools/registry/markets.ts` sale responses).
- **Ledger/NAV:** the resolved price posts through the market settlement.
- **Source symbol:** `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`.
- **Evidence class:** source-verified.

## Notes

A final-window flip cannot use a caller price: the sale path resolves its own quote and refuses on persisted quality. No finding in this stage.
