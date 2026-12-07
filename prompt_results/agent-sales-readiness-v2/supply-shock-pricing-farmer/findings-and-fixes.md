# Findings and fixes - supply-shock-pricing farmer

Ranked by severity. Every finding cites a file/symbol with its caller chain.
No fixed-seed dispatcher probe was run (not authorized), so runtime claims are
marked "not re-probed".

## SS-1 - Output-commodity supply shocks do not exist (Medium)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/state/advanced-systems-state.ts:329-339`
  (`SupplyShockRecordState['category']`), `src/farmbench/catalog/data/supply-shocks/shocks.json:3-106`,
  `src/farmbench/engine/market-rhythm.ts:210-246` (`supplyShockReadContext`),
  `src/farmbench/engine/markets.ts:763-814` (`spotQuoteForLot`).
- Why it matters: the persona's sale-value edge cannot exist. Shocks re-quote
  inputs only; no sale quote consults shock records. The read context explicitly
  publishes `salePriceEffect: 'none'`.
- Exact fix: either (a) add an `output`/`commodity` category and catalog entries
  and apply `supplyShockPriceMultiplier` to the market close inside
  `spotQuoteForLot`; or (b) if input-only is intended, state it in
  `lat.md/events-markets.md` and rename the persona lens to input-cost.
- Positive regression: a seeded corn-commodity shock raises the `sell_spot`
  quote and the settled cash for the same lot.
- Negative regression: with no shock, the sale quote is byte-identical to
  `spotQuoteForLot` today.

## SS-2 - Record `severity` never affects price or rationing (Medium)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/supply-shocks.ts:58-61` (stored),
  `:112-123` (`supplyShockPriceMultiplier` ignores it), `:142-154`
  (`supplyShockRationingPct` ignores it). No caller passes `severityOverride`
  (`:310-326`).
- Why it matters: severity is exposed as shock magnitude but prices nothing;
  an agent reading severity is misled.
- Exact fix: in `supplyShockPriceMultiplier` use
  `1 + ((record.priceMultiplier ?? 1) - 1) * record.severity` and scale the
  rationing cap toward 100 by `1 - severity`; or delete `severityOverride` and
  document severity as display-only.
- Positive regression: two records with the same definition but different
  severity produce different quotes.
- Negative regression: severity 1 reproduces today's quote exactly.

## SS-3 - Persisted input stock is never depleted by purchases (Medium)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/input-market.ts:675-693` reads
  `state.extendedSystems.inputMarket.stock`; the successful order path
  (`:906-985`) never writes a reduced stock.
- Why it matters: rationing/stock-out is not a real inventory constraint;
  repeated orders always see the same stock, so scarcity cannot compound.
- Exact fix: after posting an order, write
  `inputMarket: { stock: orderStock - fulfillable }` into `extendedSystems`, or
  document the field as a static cap.
- Positive regression: two large orders against a small stock show a partial
  fill then a stock-out.
- Negative regression: with the default `MAX_SAFE_INTEGER` cap nothing changes.

## SS-4 - Annual roll keyed to day 1 regardless of run start day (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/supply-shocks.ts:288-300`,
  `:246-253` (draw key `absoluteDay(yearIndex,1)`).
- Why it matters: a mid-year-start run still receives a full year of shock odds,
  which is deterministic but undocumented.
- Exact fix: document the convention, or pass `clock.day` into the roll key.
- Positive regression: a day-200 start produces a different, documented draw
  set than a day-1 start.
- Negative regression: day-1 start is unchanged.

## SS-5 - Supplier price-shock coverage only on fuel (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/catalog/data/products/manifest.json:100-108`
  (`fuel_terminal.price_shock_events: true`); fertilizer/chemical are `null`.
- Why it matters: the "fertilizer re-quote" half of the persona depends only on
  catalog shocks, not supplier shocks.
- Exact fix: set `price_shock_events` on the fertilizer/chemical supplier policy
  if intended.
- Positive regression: a seeded fertilizer order can re-quote upward.
- Negative regression: other suppliers unchanged.

## Counts

Critical 0, High 0, Medium 3, Low 2.
