# Stage 1 — Position authority

Scope: contracts, quantity and entry price come from state and catalog, never
a caller price.

## Result — Partially functional (`source-verified`)

## End-to-end trace

| Element | Evidence |
|---|---|
| Public tool | `buy_futures` (`src/farmbench/tools/registry/markets.ts:1601`), `close_position` (`:1759`), `get_futures_positions` (`src/farmbench/tools/registry/quotes.ts:712`) |
| Handler | `buy_futures.invoke` (`markets.ts:1607-1745`); `close_position.invoke` (`markets.ts:1765-1840`) |
| Mutation | `buy_futures` derives `entryPrice` from `futuresQuoteCents` (term structure), validates `quantityBu > 0` and `side ∈ {long, short}`, computes `marginCents = ceil/round(notional × 0.08)`, posts margin debit / cash credit, then the exchange fee; `close_position` settles at `futuresMarkPriceCents` |
| Night caller | `createMarketSystem` Night branch (`src/farmbench/engine/market-system.ts:571-579`) runs `settleExpiredFutures` → `markFuturesToMarket` → `enforceFuturesMaintenance` |
| Observation | `get_futures_positions` (live mark, `unrealizedPnlCents`, `maintenanceFloorCents`, `enablingTool`) and `Observation.sales.marketPositions` (`observe-views.ts:1846`) |
| Ledger effect | `margin` debit, `cash` credit for posted margin; `marketing` debit / `cash` credit fee with `onceKey: futures-exchange-fee:<id>:open` |
| Symbols | `FUTURES_INITIAL_MARGIN_RATE` (`src/farmbench/engine/markets.ts:134`), `futuresQuoteCents`, `futuresMarkPriceCents`, `nextFuturesPositionId` |
| Evidence class | `source-verified` |

## Gate check

| Gate | Result |
|---|---|
| Exposed | Pass — `buy_futures` schema exposes `crop`, `qty`, `quantityBu`, `side`, `deliveryDay`; no `entryPriceCents` field |
| Reachable | Pass — cash check with `INSUFFICIENT_FUNDS` + `borrow_operating_line` enabling tool |
| Effective | Pass — entry price and margin are engine-derived; a caller-supplied price is not read (`IGNORED_SALE_PRICE_ARGS`) |
| Observable | Partial — `get_futures_positions` advertises `close_position` even when a margin call is open; the observation slice advertises `buy_futures` (`FMN-07`) |
| Repeatable | Pass — monotonic position id (`nextFuturesPositionId`), unique fee `onceKey` |

## Defects observed

- `buy_futures` defaults `deliveryDay` to the current day, so a position opened
  without a delivery day is expired and cash-settled the same Night
  (`FMN-12`).
- `quantityBu` accepts fractional bushels (`FMN-13`).
- Readout tools name the wrong enabling tool for a called position (`FMN-07`).
