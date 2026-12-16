# Stage 1: Position authority

Verdict: **Pass** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | Futures open/close/roll and margin tools registered in markets | `src/farmbench/tools/registry/markets.ts:1355` (`deposit_futures_margin`) |
| Reachable | Cash and a broker contract | `src/farmbench/engine/markets.ts#FUTURES_INITIAL_MARGIN_RATE` |
| Executed | `buy_futures` creates a position with state-derived price | `lat.md/events-markets.md#Contracts and futures` |
| Effective | Entry price and quantity are engine values; exchange fee posts once per side | `src/farmbench/engine/markets.ts#postExchangeFee` |
| Observable | `get_futures_curve` publishes the same mark the Night uses | `lat.md/events-markets.md#Contracts and futures` |
| Settled | Initial margin through the ledger | `market-system.ts:1255-1345` |
| Repeatable | Position ids are engine-generated | same |

## Trace and notes

- The curve row and the Night mark share `futuresMarkPriceCents`, so the board cannot show a different price from the settlement.

Findings: none.
