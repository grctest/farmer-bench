# 04 — Price multiplier (prompt §3.4)

Question: does `supplyShockPriceMultiplier` re-quote the affected input, and
only inputs? **Evidence: source-verified.**

- Symbol: `engine/supply-shocks.ts:109#supplyShockPriceMultiplier` — stacks
  `priceMultiplier` over records with `status==='active'` and matching
  `category` (and `affectedProductIds` when stamped), floored at 1, rounded
  to 3dp. **No expiry-date check inside** — callers must pass date-filtered
  records.
- Live callers (grep, `src/`): `engine/input-market.ts:734` in
  `placeInputOrder` (via `activeSupplyShocks` date filter ✓);
  `tools/registry/market-input-quote.ts:65` in `inputMarketQuote` (caller
  `markets.ts:1686` date-filters ✓); `engine/machinery.ts:1341`
  `dieselQuoteCentsPerL` (date-filtered ✓); `engine/market-rhythm.ts:223`
  `supplyShockReadContext` (date-filtered ✓ reads);
  `engine/scheduler/index.ts:1872#postWorkOrderCosts` (**raw records, no
  date filter ✗** — an expiring-today record still multiplies burn until the
  later `supplyShocks` tick sweeps it; scheduler runs before markets in
  `standardSystemNames`).
- Re-quote lands: `placeInputOrder:739-741` `shockQuotedCents =
  round(base × multiplier)` then macro coupling (`:753`), supplier price
  shock (`:771`), standing fee (`:782`) → prepaid cash posting (`:903`).
  Diesel: `machinery.ts:1346` same pattern into refuel/TMR/observe quotes.
- Input-only proof: catalog categories (`shocks.json`) contain no crop;
  `stepMarketPrices` (`engine/markets.ts:467`) never reads shocks;
  `supplyShockReadContext` publishes `salePriceEffect:'none'`
  (`market-rhythm.ts:203,217`); `get_supply_shocks` description states
  multipliers apply "not to crop sale prices" (`advanced-systems.ts:306`).

**Works (input side).** Fuel 1.5× / fertilizer 1.8× stacking is real money on
the order and diesel paths.

**Broken/missing (prompt's named suspect seam — confirmed).**
1. **No output-commodity shock ever re-quotes a sale.** By design, but the
   lens fails: a fertilizer spike cannot raise the corn sale price in-engine
   (F-05-1).
2. **Category-mismatch dead entries.** Fertilizer shock lists
   `affected_product_categories:["fertilizer","soil_amendment"]` and grid
   lists `["utility"]`, but the record `category` stays
   `fertilizer`/`grid`, and consumers match `record.category ===
   product.category` first — soil-amendment and utility products are never
   re-quoted despite the catalog/load-time validation claiming they resolve
   (F-05-2). Parts (1.4×, `affected:[]`) likewise prices nothing.
3. Scheduler burn path uses status-only filtering and the code-literal
   diesel base, diverging from `dieselQuoteCentsPerL` (F-05-3 Low).
