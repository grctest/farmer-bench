# 06 — Input-market wiring (prompt §3.6)

Question: do `SUPPLIER_PRICE_SHOCK_PROBABILITY` and `SUPPLIER_PRICE_SHOCK_PCT`
actually fire on the supplier quote path? **Evidence: source-verified.**

- Constants: `engine/input-market.ts:69#SUPPLIER_PRICE_SHOCK_PROBABILITY =
  0.2`, `:72#SUPPLIER_PRICE_SHOCK_PCT = 25`; sibling strike `:75 = 0.15`.
- Order path (fires): `placeInputOrder:762-779` — when
  `supplier.price_shock_events === true` **and** `options.seed` is supplied,
  draws `uniform(seed,'markets',day,'supplier_price_shock:<year>:<supplier>')`;
  on fire, `supplierQuotedUnitPriceCents(macroQuoted,100,true,25)` (+25%)
  and `priceShockApplied:true` in result data (`:988`). Tool passes seed:
  `tools/registry/inputs.ts:413-415` (`context.seed`). Strike draw is the
  twin at `:689-709` (`STOCK_OUT` with `strike:true`).
- Quote path (does **not** fire): `inputMarketQuote`
  (`market-input-quote.ts:54-144`) applies catalog-shock multiplier + macro
  only, and merely *reports* the policy flags (`priceShockEvents`,
  `strikeExposure` `:138-139`). `get_input_market` (`markets.ts:1686`) never
  draws. So for a flagged supplier on a shocked day, **order price = quote
  price × 1.25** (and an order can `STOCK_OUT` on strike while the quote
  shows stock) — a quote/order parity break on exactly the path the prompt
  names ("supplier quote path").
- Determinism note: the draw key has no order counter, so every order to the
  same supplier on the same day draws identically — predictable if the agent
  could see it, but the quote tool hides the draw entirely.
- Standing parity gap (same finding): quote `available` =
  rationed(category cap) (`market-input-quote.ts:80-88`), while the order
  path caps by persisted stock and multiplies by supplier-standing
  availability (`input-market.ts:659-676`, neutral ≈0.9 fill) and the
  standing service-fee multiplier (`:671,782`) — none shown in the quote.

**Verdict.** Constants are live on the *order* path with a real +25%
re-quote; they are dead on the *quote* path the agent reads first. Filed as
F-05-3 (Medium): extract one pricing pipeline used by both, or publish the
draw outcome (`priceShockApplied` for today/supplier) in the quote.
