# 06 · Finance path — does `createFinanceSystem` settle the announcement into cash/receivable?

**Verdict: PASS for price movement; settlement itself is via the sale outlets (shared F-01 cap)** `[source-verified]`

## What the finance path actually does with reports

`createFinanceSystem` (`src/farmbench/engine/finance-system.ts:143-210`) is the
Night composer. Its rhythm step (`advanceMarketRhythmNight`, :201) moves
`market.pricesCents` — it posts **no ledger entry and moves no cash** for the
report itself. That is correct separation: the announcement changes the quote;
cash moves only when a sale settles against the quote.

## From quote to cash (live chain)

Report Night → next-day `get_market_prices`/`get_spot_quote` show stepped close →
sale outlet settles through the shared choke point:

- `sell_spot`: `counterpartySalePriceCents(live close × standing)`
  (`engine/market-system.ts:1297-1318`) → `settledLotPriceCents` →
  `sellSpotLot` posts cash debit / `crop_sales` credit
  (`tools/registry/markets-tool-sell-spot.ts:242-251,583-695`;
  `engine/markets.ts:895-933`).
- Deferred-pay forwards signed before/after the report book receivables at the
  signed price and collect in `settleDueForwardContracts`
  (`engine/marketing-contracts.ts:802-861`) — announcement exposure there is via
  the signing-day spot (`:527-528`), not the settlement-day step (except HTA/
  basis/min-price variants, `:1049-1062`).
- Futures marks re-price off `marketPrice` nightly
  (`engine/market-system.ts:1704-1726`), so a report step moves open-position
  unrealised P&L the same Night it lands (markets system runs before finance;
  the mark catches the step the *next* Night — one-tick lag, LOW).

## Economic caveat

The stepped close is capped by lot book value at spot-family outlets (audit 01
F-01): a +180 bps supply/demand step on a lot booked at catalog base pays zero
extra at `sell_spot`. Downside steps (adverse announcement) *do* reduce payout —
the announcement option is one-sided at spot, two-sided via futures/forwards.
