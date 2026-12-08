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

Re-verified: the category union (`advanced-systems-state.ts:329-339`) still has no crop/output
member, every catalog shock is input/infrastructure (`shocks.json:3-106`) and `supplyShockReadContext`
still publishes `salePriceEffect: 'none'`, `context: 'input-cost'` (`market-rhythm.ts:210-246`)
(source-verified).

Fix assessment: **Needs improvement** - applying the multiplier only inside `spotQuoteForLot`
would leave limit fills, elevator settlement, forward contracts, direct channels and futures marks
at the unshocked price, recreating the fragmented price authority (one quote, many outlets).
Apply it in the canonical sale-price reader (`counterpartySalePriceCents`/`settledLotPriceCents`)
or in every outlet, and make the observation tool report the same multiplier. Option (b), renaming
the lens to input-cost, has no regression risk.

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

Re-verified: `severity` is stored at `supply-shocks.ts:58-61`, ignored by
`supplyShockPriceMultiplier` (`:112-123`) and `supplyShockRationingPct` (`:142-154`), and no caller
passes `severityOverride` (`:310-326`) (source-verified).

Fix assessment: **Needs improvement** - `severity` is always `definition.severity` today (no
override caller), so folding it into the multiplier is a static rescale of every catalog
multiplier, not a new behaviour; it would change every current quote. The rationing half is also
ambiguous/inverted: "scale the cap toward 100 by 1 - severity" would *loosen* rationing as severity
rises (the cap should fall toward 0). Either delete `severityOverride`/`severity` from the readout
as display-only, or calibrate `definition.severity` as the actual multiplier and cap. If kept,
require: severity 1 reproduces today's quote, and severity 0 must not make rationing looser than
the definition cap - otherwise the formula is inverted.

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

Re-verified: `state.extendedSystems.inputMarket.stock` is read at `input-market.ts:676-680` (and
`market-input-quote.ts:140-144`) but never written on the order path (`input-market.ts:906-1022`)
(source-verified).

Fix assessment: **Needs improvement** - the stock field is a single scalar shared by every product
(`state/types.ts:324-327`), so the proposed decrement would deplete one global pool across all
categories. Make the stock per product or per category first, update both the order and quote
readers, and keep the default cap behaviour. Positive regression: two large orders of the same
product show a partial fill then a stock-out, while a different product is unaffected.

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

Re-verified: the roll is invoked with `day: 1` (`supply-shocks.ts:298`) and keyed on
`absoluteDay(yearIndex, day)` (`:246-253`) regardless of the run's start day (source-verified).

Fix assessment: **Valid as written** - documenting the convention is regression-free; keying on
`clock.day` changes only mid-year starts (day-1 starts are unchanged), which the positive
regression already checks.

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

Re-verified: `fuel_terminal` is still the only supplier with `price_shock_events: true`
(`catalog/data/products/manifest.json:107`); every other supplier is `null` (source-verified).

Fix assessment: **Valid as written**, with one caveat: the seeded supplier shock draw is keyed per
supplier/year/day (`input-market.ts:780-786`), not per product, so enabling it for the fertilizer
supplier shocks all of that supplier's products on the same day. The read quote (`market-input-quote.ts:110-131`)
uses the same key, so no read/write divergence.

## New findings (enhancement pass)

## NEW-01 - Shock duration draw omits the shock id, so same-day shocks share one draw

- **Severity:** Low (determinism/provenance drift)
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/supply-shocks.ts:33-48` (`uniform(seed, 'supply.shocks',
  absoluteDay(yearIndex, day), 'duration', 0)`), versus the annual roll key which includes the
  definition id (`:246-253`).
- **Why it matters:** every shock created on the same day draws the same uniform for its duration,
  so durations are correlated 1:1 across unrelated shocks (scaled only by each catalog band). The
  roll lottery is per-definition; the duration lottery is not, which makes the seeded record set
  less independent than it appears and makes a two-shock day non-reproducible from the definition
  list alone.
- **Fix:** include `definition.id` in the duration coordinate, e.g.
  `uniform(seed, 'supply.shocks', absoluteDay(...), 'duration-' + definition.id, 0)`.
- **Regression scenarios:**
  - Positive: two shocks starting the same day get independent durations within their own bands.
  - Negative: a single shock's duration is stable for a fixed seed (note the coordinate change
    re-rolls existing durations, so a seed-compatibility note is required).

## Enhancement pass summary

| ID | Original severity | Disposition |
| --- | --- | --- |
| SS-1 | Medium | Confirmed (fix: needs improvement) |
| SS-2 | Medium | Confirmed (fix: needs improvement) |
| SS-3 | Medium | Confirmed (fix: needs improvement) |
| SS-4 | Low | Confirmed (fix: valid) |
| SS-5 | Low | Confirmed (fix: valid, caveat) |
| NEW-01 | - | New (Low) |

Counts: confirmed 5, corrected 0, invalidated 0, superseded 0, needs-runtime 0, new 1.
Severity totals: Critical 0, High 0, Medium 3, Low 2 (original) -> Critical 0, High 0, Medium 3,
Low 3 (enhanced).
