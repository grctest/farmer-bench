# 01 — Orientation (prompt §3.1)

Question: can the agent see commodity prices and input quotes together before
deciding on a sale? **Evidence: source-verified.**

- Commodity side: `get_market_prices` (`tools/registry/observe.ts:891`) returns
  the full `state.market` (prices, profiles incl. corn `basePriceCents`,
  `lastClose`). Observation saleable-lot slice carries per-lot
  `basePriceCentsPerUnit`/`spotQuoteCentsPerUnit`
  (`engine/observe-views.ts:797,856`).
- Input side: `get_input_market` (`tools/registry/markets.ts:1677`) returns,
  per product, `basePriceCents`, shocked+macro-adjusted `unitPriceCents`,
  `commodityMovePct` (rounded, `market-input-quote.ts:121`), `priceMultiplier`,
  bulk tiers, availability/ETA (`market-input-quote.ts:111-143`). Fuel view in
  observation carries `dieselQuoteCentsPerL` (`engine/observe.ts:249`).
- Joint read: both legs are one tool call apart, and the quote exposes enough
  arithmetic (base, shock multiplier, move %) to *derive* the applied beta for
  indexed products — but the beta table and the (zero) energy move are never
  published directly (F-06-3 Low).

**Works.** The agent can pair today's corn deviation with today's fertilizer/
diesel quotes before selling. **Gap.** No single view publishes
`MACRO_COUPLING_BETAS` or `energyMovePct`; the dead energy leg is invisible
unless the agent reads source — orientation overstates coupling completeness.
