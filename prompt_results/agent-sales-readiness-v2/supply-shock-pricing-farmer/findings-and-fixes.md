# Findings and fixes — supply-shock-pricing farmer

Severity-ranked. Evidence: **source-verified** (file/symbol + live-caller
chain). No probe evidence is claimed (operator override). Each fix names the
exact file/symbol and a proposed regression test (+ = new failing-then-passing
test, − = existing behavior to preserve).

## F-05-1 — High (economic lens) — No output-commodity shock re-quotes any sale

- **Evidence.** Catalog `src/farmbench/catalog/data/supply-shocks/shocks.json`
  categories are fuel/fertilizer/parts/grid/bridge/broadband only;
  `engine/markets.ts:467#stepMarketPrices` never reads shocks;
  `engine/market-rhythm.ts:217#supplyShockReadContext` hard-codes
  `salePriceEffect:'none'`; `tools/registry/advanced-systems.ts:306`
  documents the same. Live sale chain
  `sell_spot → markets-tool-sell-spot.ts:685#sellSpotLot →
  markets.ts:771#settledLotPriceCents` contains no shock term.
- **Impact.** The prompt's named suspect seam is confirmed *by design*: the
  persona can react to input shocks only by spending less,never by selling
  into a shocked output price.
- **Fix.** Decide intent explicitly. If output shocks are wanted: (1) add
  output definitions to `shocks.json` (e.g. category `corn`/`soybean` with
  bounded multiplier ≤ the event-spike ceiling), (2) extend the category
  type in `catalog/schemas.ts#SupplyShockDefinition`, (3) consume active
  output records in `engine/market-system.ts:339` after `stepMarketPrices`
  (overlay on `basePricesCents`, mirroring the existing `price_spike`
  overlay at `:367-381`, so it never compounds into the reverting
  deviation), (4) flip `salePriceEffect` in `supplyShockReadContext` for
  output categories. If not wanted: keep code, but the prompt/lat wording
  ("fires on … output") should be corrected — no code change.
- **Proposed regression.** + unit test: seed a corn-category record via
  `createSupplyShockRecord`, run `createMarketSystem` evening tick, assert
  `marketPrice(corn)` rose by the bounded multiplier and `sellSpotLot`
  proceeds reflect it; − `shocks.json` input entries unchanged for
  `placeInputOrder` pricing.

## F-05-2 — Medium — Catalog-affected categories never match (soil_amendment, utility, parts)

- **Evidence.** `shocks.json`: fertilizer `affected:[fertilizer,
  soil_amendment]`, grid `affected:[utility]` category `grid`, parts
  `affected:[]`. Consumers gate on `record.category === product.category`
  first: `engine/supply-shocks.ts:116#supplyShockPriceMultiplier`,
  `:137#supplyShockRationingPct`, used by `input-market.ts:715,734` and
  `market-input-quote.ts:65,78`. `affectedProductIds` (stamped at
  `supply-shocks.ts:297-300`) is only consulted *after* the category match.
  Bundle validation (`catalog/loader.ts:801`) checks the categories exist,
  not that they can ever match.
- **Impact.** Two advertised shock effects are dead; parts 1.4× prices
  nothing. Only fuel/fertilizer records (category == product category by
  coincidence) work.
- **Fix.** In `supply-shocks.ts`, store `affectedProductCategories` on the
  record (or match on `affectedProductIds` when present, falling back to
  category), and update `supplyShockPriceMultiplier` /
  `supplyShockRationingPct` / `supplyShockSubstitutes` /
  `activeRationingShock` to use it. Alternatively change catalog
  `category` values to `utility` etc. — but the record-category route
  preserves notice wording. Guard broadband `rationing_pct:0` (F-05-5)
  before widening matches.
- **Proposed regression.** + test: fertilizer record active → quote/order a
  `soil_amendment` product shows 1.8× (or the intended) multiplier; grid
  record → `utility` product rationed. − fuel/fertilizer product pricing
  byte-identical.

## F-05-3 — Medium — Quote/order divergence: supplier price-shock, strike, standing invisible at quote

- **Evidence.** Fires only in `engine/input-market.ts:689-709` (strike) and
  `:762-779` (price shock, needs `price_shock_events` + seed) and
  standing/stock at `:659-676,782`. Quote path
  `tools/registry/market-input-quote.ts:54-144` applies catalog multiplier +
  macro only and reports the *flags* (`:138-139`), never the draw/fill.
  Caller chain differs: quote = `markets.ts:1686#get_input_market`, order =
  `tools/registry/inputs.ts:395 → placeInputOrder`.
- **Impact.** Agent plans on a price/availability the order then contradicts
  by up to +25% or a strike `STOCK_OUT` — the prompt's §3.6 "supplier quote
  path" is exactly where it does not fire.
- **Fix.** Extract the unit-price/fill computation from `placeInputOrder`
  into a shared quoter (e.g. `quoteInputOrder(state, product, supplier,
  quantity, seed)` in `engine/input-market.ts`) used by both
  `inputMarketQuote` (with today's draw published as
  `priceShockApplied`/`strikeExpected`) and `placeInputOrder`; or, minimally,
  have `get_input_market` run the same seeded draws for the current
  day/supplier and surface `unitPriceCents` identical to the order's.
- **Proposed regression.** + test: flagged supplier, seeded shocked day →
  `get_input_market` unit price equals `order_input` result `unitPriceCents`
  and `priceShockApplied` agrees. − unflagged suppliers byte-identical.

## F-05-4 — Low — No supply-shock slice in the main observation

- **Evidence.** `engine/observe-views.ts:777#buildSalesObservationSlices`
  has saleable/marketing/buyer-terms slices but no shock slice;
  `engine/observe.ts:2731` only toggles the system name. Shocks are visible
  via notices + dedicated tools (01).
- **Fix.** Add a bounded `supplyShocks` slice in
  `buildSalesObservationSlices` (active records: shockId, category,
  expiresDay, multiplier/rationing for fuel+fertilizer, `enablingTool:
  'get_supply_shocks'`), mirroring the marketing slice pattern (`:1462`).
- **Proposed regression.** + observation test with an active record asserts
  the slice; − absent seam ⇒ slice absent (comparability).

## F-05-5 — Low — Dormant second advance path + inert broadband record

- **Evidence.** `engine/market-system.ts:93,315` advances shocks when
  `createMarketSystem` gets `options.supplyShocks`; standard assembly
  (`engine/systems.ts:196`) never passes it — only the `supplyShocks` tick
  system (`systems.ts:198`) is live. `shocks.json:98` broadband
  `rationing_pct:0` is inert solely due to no category match.
- **Fix.** Remove the `market-system.ts` advance branch (single caller:
  tick system), or document it as the preview path with a test. Set
  broadband rationing to a sane ≥50 or remove the entry before F-05-2 lands.
- **Proposed regression.** + test that toggling systems leaves
  `lastUpdateYearIndex` advancing once/tick; − annual roll outcomes for a
  fixed seed unchanged.

## F-05-6 — Info (economic calibration) — Annual-only onset, ≈0.34 shocks/yr

- **Evidence.** `supply-shocks.ts:268-279` (once/year, day-1 draw);
  probabilities in `shocks.json` (sum ≈0.34). Most 365-day years contain no
  shock; onset timing is always year-start.
- **Fix.** Product decision only: raise probabilities, add a mid-year
  second draw keyed per half-year, or accept rarity. If changed, update
  `lat.md/events-markets.md#Supply shocks and competitors` numbers.
- **Proposed regression.** − none (behavior change needs golden/baseline
  review per `README.md` golden rules if scripted-year hashes move).

## F-05-7 — Low (hardening) — Engine `sellSpotLot` accepts a caller price inside 0.5×–2× band

- **Evidence.** `engine/markets.ts:872-879`: above-cap/sample → engine
  quote; below-quote caller price would settle low. Tool layer blocks named
  aliases (`markets-tool-sell-spot.ts:223`), and all in-tree callers pass
  engine-derived prices, so this is not tool-reachable today.
- **Fix.** In `sellSpotLot`, settle at the authoritative quote unless the
  caller price came from a whitelisted internal derivation (or clamp the
  accepted band to the published advice cap when a signal is present).
- **Proposed regression.** + test: direct `sellSpotLot` with half-quote
  price settles at quote (or throws) per chosen contract. − `sell_spot`
  tool proceeds unchanged.

## Explicitly verified-good (no fix)

`rollSupplyShocks`/`createSupplyShockRecord` seeded determinism and live
tick wiring; `placeInputOrder` rationing/refund/standing postings;
`revalidateSupplyShockExposure` pending-order refunds and bridge delays;
caller-price rejection at schema + handler for `order_input`/`sell_spot`.
