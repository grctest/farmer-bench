# 02 — Beta table (prompt §3.2)

Question: does `MACRO_COUPLING_BETAS` define real per-input betas, and is the
energy leg hard-coded to zero? **Evidence: source-verified. Answer: betas
real, energy leg effectively zero.**

- Table: `engine/input-market.ts:59-66`
  `fertilizer {commodity .35, energy .25}`,
  `chemical {.2, .15}`, `diesel {.1, .6}`, `feed {.45, .05}` — documented
  provisional ("pending Lane A calibration", `:51-58`).
- Catalog linkage is real: products carry `price_index` values matching the
  keys — fertilizer (`catalog/data/products/fertilizer.json:10`), chemical
  (`crop_protection.json:10`), diesel (`fuel.json:10`), feed (`feed.json:13`);
  all other product files use `null` (pass-through). Unknown/null index ⇒
  unchanged price (`input-market.ts:112-114`).
- Energy leg: the *table* is non-zero, but every live caller invokes
  `macroAdjustedUnitPriceCents(base, index, commodityMove)` with no fourth
  argument — `placeInputOrder:753`, `inputMarketQuote:73`,
  `dieselQuoteCentsPerL:1355` — so `energyMovePct` takes its default `0`
  (`input-market.ts:106`) everywhere. Comments admit it: "energy leg prices
  at 0 pending the energy ticker — Lane A" (`:80,743-744`-hydrogen).
- No energy ticker exists to pass: `MarketState`
  (`engine/markets.ts:51-63`) holds crop `pricesCents` only; no diesel/energy
  series is stepped anywhere (grep: no caller passes a 4th argument).

**Verdict.** Named suspect seam **confirmed**: diesel's headline 0.6 energy
beta (and fertilizer .25 / chemical .15 / feed .05) can never move a quote in
the current engine. Filed F-06-1 (High).
