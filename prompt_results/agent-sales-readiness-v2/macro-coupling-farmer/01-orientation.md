# Stage 1 — Orientation (see commodity prices and input quotes together)

## Operational question

Can the agent see commodity prices and the beta-adjusted input quotes together
before deciding on a sale?

## What the engine offers

- `get_market_prices` (order 19) returns the whole `MarketState`, including
  `pricesCents`, `priceProfiles` and `lastClose` —
  `src/farmbench/tools/registry/observe.ts#observeToolEntries`.
- `get_input_market` (order 74) returns one quote per catalog product with
  `unitPriceCents`, `priceIndexId`, `commodityMovePct`, `betaCommodity`,
  `betaEnergy`, `energyMovePct`, supplier standing multiplier, strike and
  price-shock outcomes, bulk tiers, availability, ETA and the market status —
  `src/farmbench/tools/registry/markets.ts#marketsToolEntries`,
  `src/farmbench/tools/registry/market-input-quote.ts#inputMarketQuote`.
- `get_observation` surfaces a `sales` slice with `saleableLots`,
  `buyerTerms` and `enablingTool` hints —
  `src/farmbench/engine/observe.ts#buildObservation`,
  `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`.
- `get_input_market` quote derivation is documented in
  `lat.md/marketing-channels.md#Input market quote derivation`, and the
  macro-coupling contract in `lat.md/machinery-labor.md#Inputs and upkeep`.

## What works

- **Commodity close is readable.** After one dispatcher day the board shows
  `corn: 462` against the catalog profile base `460`, with
  `lastClose: {yearIndex: 0, day: 1}` — a real evening close, not a fixture
  (`probes/probe-macro-orientation.seed1.out`).
- **Input quotes are readable and self-describing.** `get_input_market`
  returns 73 product quotes; the fertilizer quote publishes `basePriceCents`
  55, `unitPriceCents` 55, `commodityMovePct` 0.43, `betaCommodity` 0.35,
  `betaEnergy` 0.25 and `energyMovePct` 0.
- **The two boards agree.** The corn-sourced `commodityMovePct` shown on the
  quote (0.43) is exactly `commodityReferenceMovePct(462, 460)`, and the
  order path publishes the same terms (`probes/probe-macro-quote-order.seed1.out`).
- **A sale-opportunity lever exists in the closed catalog but is not always
  surfaced.** `src/farmbench/engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES`
  defines `sell_spot` and `market_rhythm` with enabling tools, but a direct
  `buildObservation` call on the seed-1 opening state returned only
  `sell_cull`, `poultry`, `crop`, `livestock_processing`, `herd`, `health`,
  `bootstrap_herd` and `buy_ppe` — the macro-sale levers were not in the
  bounded `opportunities` slice
  (`probes/probe-macro-opportunities.seed1.out`).
- **Sale quotes are state-derived and freshness-stamped.** Each saleable lot
  carries `netQuoteCentsPerUnit`, `quoteDay` and `quoteAgeDays`, so a stale
  close cannot be silently presented as today's price
  (`src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`).

## What is broken or missing

1. **No single read shows commodity prices and input quotes together.**
   `get_observation` has no commodity price board and no input quotes; the two
   boards are separate tools (`probe-macro-orientation.seed1.out`:
   `observationHasInputQuotes: false`, `observationHasCommodityBoard: false`).
   `get_input_market` publishes the derived `commodityMovePct` but not the
   `corn` price or the base it was measured against, so an agent that only
   reads the input board cannot explain or forecast the move without a second
   call to `get_market_prices`. Fix: include a `commodityReference`
   `{crop, priceCents, basePriceCents, movePct}` block in
   `inputMarketQuote`/`get_input_market`, or a macro board in
   `buildObservation`.
2. **The bounded sales slice can hide the lot the agent just harvested.**
   `buildSalesObservationSlices` sorts all positive-quantity lots by id and
   cuts to `SALES_SLICE_LIMIT` (4) *before* any sellability filter, and
   `boundSalesSlices` trims that array again to fit a 900-character budget.
   In the seed-1 probe a 1,000 bu corn lot added as `L-MACRO-CORN` never
   appeared in `get_observation.sales.saleableLots`; only the opening diesel
   lot `L-001` did (`probe-macro-orientation.seed1.out`). The agent can still
   reach the lot through `get_inventory` / `sell_spot`, but the orientation
   slice does not tell it the corn is saleable or what the engine quote is.
   Fix: filter to sellable lots before slicing, prioritize fresh/large lots,
   and publish `saleableLotsDropped` with `enablingTool: get_inventory`.
3. **`buyerTerms` is absent on a fresh run** (`buyerTermsEnablingTool: null`
   in the probe) because it is emitted only when the elevator counterparty
   list is populated; the agent therefore does not get a standing/premium
   read on day 2. Fix: always publish the elevator standing band and
   multiplier once `state.reputation` exists, independent of counterparty
   rows.

## How the agent would actually orient

1. `get_market_prices` → read `pricesCents.corn`, `priceProfiles.corn.basePriceCents`, `lastClose`.
2. `get_input_market` → read the indexed quotes and their beta terms.
3. `get_observation` → see saleable lots and buyer terms (subject to the slice
   issue above).
4. `sell_spot` on a named lot → get the authoritative per-lot engine quote.

No call in this sequence supplies a price; every number is state-derived.

## Evidence

- `probes/probe-macro-orientation.seed1.ts` / `.out` — runtime-probed, seed 1, day 2.
- `probes/probe-macro-quote-order.seed1.ts` / `.out` — runtime-probed, seed 1, day 7.
- `probes/probe-macro-opportunities.seed1.ts` / `.out` — buildObservation on opening state.
- `src/farmbench/engine/observe.ts#buildObservation`
- `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`
- `src/farmbench/engine/observe-views-slices.ts#SALES_SLICE_LIMIT` / `#boundSalesSlices`
- `src/farmbench/tools/registry/markets.ts#marketsToolEntries` (`get_input_market`)
- `src/farmbench/tools/registry/observe.ts#observeToolEntries` (`get_market_prices`)
- `lat.md/marketing-channels.md` — Input market quote derivation
- `lat.md/enterprise-economics.md` — Ancillary income and pricing helpers

