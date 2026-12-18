# Stage 1 - Orientation

**Stage question:** can the agent see contract expiries and any curve quotes
before entering a futures position?

**Persona:** the futures-curve farmer, an AI agent playing one fixed-seed
(`--seed 1`) 365-day season through the public tool surface. It reads the term
structure, compares near and deferred contracts, and rolls a carry position.
No live model provider is invoked in this audit; no heavy run is executed.

## Design intent (docs)

- `lat.md/events-markets.md#Contracts and futures` - futures are cash-settled
  hedges; the curve is the same quote the nightly mark and `close_position`
  settle; a delivery day behind the current day prices next year's contract.
- `lat.md/tools.md#Observations` - the observation is the compact per-round
  view; tools are the full surface.
- `lat.md/marketing-channels.md` - channel/price authority is engine state,
  never caller input (the futures curve follows the same rule).

## Agent surface

- `get_futures_curve` (`src/farmbench/tools/registry/quotes.ts#getFuturesCurve`,
  order 74.3, phase `*`, read-only): per-delivery-day quotes from
  `futuresQuoteCents`, plus `spotCents` and `enablingTool: 'buy_futures'`.
- `get_futures_positions` (`#getFuturesPositions`, order 75): open book with
  marks, unrealized P&L, maintenance floor and expiry.
- `buy_futures`, `close_position`, `deposit_futures_margin` in
  `src/farmbench/tools/registry/markets.ts#marketsToolEntries`; `roll_futures`
  in `src/farmbench/tools/registry/advanced-systems.ts#rollFuturesTool`.
- Observation: `sales.marketPositions` in
  `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` shows
  open positions with `expiryDay`/`expiryYearIndex`, margin, floor, call risk
  and `marginCallAmountCents`; `hedge_futures` in
  `src/farmbench/engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES` names
  `buy_futures`; the deadline wall (`src/farmbench/tools/registry/finance.ts#upcomingNamedDeadlines`
  and `src/farmbench/engine/observe-alerts.ts#namedDeadlines`) lists
  `futures_expiry:<id>` with `close_position`.

## What works (source-verified)

- The curve is readable before entry: `get_futures_curve` is registered in
  `quotesToolEntries`, phase `*`, and accepts `deliveryDays` (typed 1..365
  integers in `src/farmbench/tools/input-schema-fallbacks.ts#toolArgSchema`).
- Expiries are visible on existing positions (tool and observation) and on the
  deadline wall with an enabling tool.
- `hedge_futures` keeps a futures lever in the bounded opportunity list.

## What is broken or missing

- **FC-06:** the agent observation carries no curve at all - the only agent
  curve surface is the tool call - and each curve row omits the contract year,
  so a past delivery day (priced as next year's contract by
  `futuresQuoteCents`) is indistinguishable from this year's. The human
  dashboard has a curve board (`futuresCurveViews` in
  `src/_elysia/app/src/sessions/observation.ts`) that the agent does not.
- **FC-07:** open positions in the observation point at `buy_futures` rather
  than `close_position`/`deposit_futures_margin`.
- **FC-08:** `buy_futures`'s description never mentions `deliveryDay`, which
  selects the contract; the default is today.

## Fixes

1. Add `deliveryYearIndex` and `daysToExpiry` to `get_futures_curve` rows.
2. Point observation position hints at the managing tool (FC-07).
3. Document and, ideally, require the delivery day on `buy_futures` (FC-08).
