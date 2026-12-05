# Findings and fixes — macro-coupling farmer

Severity-ranked; **source-verified** evidence with live-caller chains.
No probes claimed (operator override). + = proposed new regression,
− = behavior to preserve.

## F-06-1 — High — Energy leg hard-coded to zero at every live caller

- **Evidence.** `engine/input-market.ts:102-106#macroAdjustedUnitPriceCents`
  defaults `energyMovePct = 0`; the only three production callers omit it:
  `input-market.ts:753#placeInputOrder`,
  `tools/registry/market-input-quote.ts:73#inputMarketQuote`,
  `engine/machinery.ts:1355#dieselQuoteCentsPerL`. No energy series exists in
  `MarketState` (`engine/markets.ts:51`). Betas at stake:
  `input-market.ts:62-65` diesel energy .6, fertilizer .25, chemical .15,
  feed .05. Comments concede it (`:80`, `:743`).
- **Impact.** Diesel quotes never respond to energy moves — the prompt's
  named suspect seam, confirmed. A +10% energy move should add +6% to diesel
  and +2.5% to fertilizer; today it adds 0%.
- **Fix.** (1) Add an energy reference to market state: cheapest honest
  option is a stepped `energy` price in `stepMarketPrices`
  (`engine/markets.ts:467`) seeded on its own stream key with a published
  base (e.g. reuse the diesel catalog base), or derive `energyMovePct` from
  the diesel product's own catalog index deviation — pick one authority.
  (2) Pass it at all three call sites above. (3) Surface `energyMovePct` and
  the applied `energyBeta` in `inputMarketQuote` output and order results.
  (4) Update lat `marketing-channels#Product quote` numbers.
- **Proposed regression.** + unit test: fixed state, corn move 0, energy
  move +10% ⇒ diesel unit price ×1.06, fertilizer ×1.025, feed ×1.005 via
  `macroAdjustedUnitPriceCents` *and* via `placeInputOrder`/`get_input_market`
  parity. − commodity-only cases byte-identical to today.

## F-06-2 — Medium — Calibrated FSA baseline disconnected from coupling

- **Evidence.** `engine/calibrated-finance.ts:281#FSA_CALIBRATED_REFERENCE_CENTS`
  (corn 442) is used only by programs/FSA readouts
  (`engine/programs.ts:242`, `engine/fsa.ts:86`,
  `tools/registry/programs.ts:175`). All coupling call sites use profile
  base (default corn 500): `input-market.ts:751`, `markets.ts:1696`,
  `machinery.ts:1353`.
- **Impact.** Two different "reference" corn prices coexist; the calibrated
  one the prompt expects is inert for quotes. Move% differs by ~13% relative
  between baselines at the same close.
- **Fix.** Decide one baseline. If FSA: replace `priceProfiles['corn']
  .basePriceCents` with `FSA_CALIBRATED_REFERENCE_CENTS.corn` at the three
  call sites (single helper, e.g. `commodityReferenceMovePct` gains the
  baseline argument at `input-market.ts:82`). If profile base is intended:
  document that in lat and treat this finding as doc-only.
- **Proposed regression.** + test: corn close 500 ⇒ move +13.12% (FSA) or 0%
  (profile) consistently across order/quote/diesel. − ARC/PLC payments
  unchanged.

## F-06-3 — Low — Betas and energy move unpublished at orientation

- **Evidence.** Quotes publish `commodityMovePct` but not the applied beta
  or energy term (`market-input-quote.ts:111-143`); `get_market_prices`
  publishes profiles only. Agent must read source to learn betas are
  provisional and energy is 0.
- **Fix.** Add `betaCommodity`/`betaEnergy`/`energyMovePct` (null index ⇒
  nulls) to `inputMarketQuote` return and `placeInputOrder` result data.
- **Proposed regression.** + schema/observation test asserting fields;
  − existing fields unchanged.

## F-06-4 — Medium (economic) — Single corn reference for all indexes

- **Evidence.** All three callers compute the move from corn only
  (`input-market.ts:750`, `markets.ts:1695`, `machinery.ts:1352`), including
  for feed (βc .45) and chemical (.2) whose natural references differ.
  Soybean/wheat closes exist in the same `pricesCents` map but are unused.
- **Impact.** A soybean rally does not move feed/fertilizer quotes; a corn
  rally moves everything whether or not that input co-moves with corn.
  Economic distortion, not a wiring break.
- **Fix.** Per-index reference map in `input-market.ts` (e.g.
  `REFERENCE_CROP_BY_INDEX = { fertilizer:'corn', feed:'soybean', … }`)
  used by the three call sites; keep corn fallback for unmapped indexes.
- **Proposed regression.** + test: soybean-only move changes feed quote, not
  fertilizer. − corn-move cases unchanged if corn stays their reference.

## F-06-5 — Low — Scheduler fuel burn bypasses macro/catalog diesel authority

- **Evidence.** `engine/scheduler/index.ts:1872-1896#postWorkOrderCosts`
  prices burn at `DIESEL_PRICE_CENTS_PER_L × supplyShockPriceMultiplier`
  (raw, non-date-filtered records) vs the canonical
  `engine/machinery.ts:1329#dieselQuoteCentsPerL` (catalog base × filtered
  shocks × macro) used by refuel/TMR/observation.
- **Impact.** Two fuel prices in one run; coupled/shocked diesel still posts
  the uncoupled burn cost through work orders.
- **Fix.** Route `postWorkOrderCosts` through `dieselQuoteCentsPerL`
  (pass catalog diesel product + market), date-filtering shocks inside it.
- **Proposed regression.** + test: active fuel shock + corn move ⇒ burn
  posting equals diesel-quote-based litres cost. − no-shock/no-move burn
  unchanged at published base.

## F-06-6 — Info — Negative commodity moves discount inputs without a floor at base

- **Evidence.** `macroAdjustedUnitPriceCents:115-124` floors only at 1¢;
  a −20% corn deviation cuts fertilizer ≈7%. Lat documents cents floor only
  (`marketing-channels#Product quote`).
- **Fix.** None unless design wants asymmetry; if so floor at base in the
  same function and update lat.
- **Proposed regression.** − current symmetric behavior pinned by test
  either way.

## Verified-good

Commodity-leg parity across order/quote/diesel; caller-price rejection
(07); evening-close derivation and idempotence (03); catalog `price_index`
linkage for the four indexed families (02).
