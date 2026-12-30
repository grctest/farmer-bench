# Findings and fixes

Derived on 2026-12-28 from the current tree for `prompts/sales-prompts/01-seasonal-price-path-farmer.md`. Every finding cites either a file/symbol with its live-caller chain or a `--seed 1` probe result.

## Severity-ranked findings

### F1 — Medium — Volatility and seasonal-pulse calibration is unprovenanced code literals

- **Where:** `src/farmbench/engine/markets.ts:490-494` (`COMMON_DAILY_VOLATILITY = 0.006`, `CROP_DAILY_VOLATILITY = 0.012`, `DAILY_MEAN_REVERSION = 0.12`, `PRE_HARVEST_PREMIUM = 0.04`, `HARVEST_DISCOUNT = 0.1`) and `#DEFAULT_PRICE_PROFILES` peak days (`markets.ts:351-470`).
- **Live chain:** `createMarketState` (`markets.ts:498`) → `stepMarketPrices` (`markets.ts:582`) → `createMarketSystem` (`market-system.ts:489`) → `createStandardSystems` (`systems.ts:278`). All five constants are read on every evening close.
- **Evidence:** `rg` across `src/farmbench/catalog/source-register.ts` finds no volatility, mean-reversion or peak-day record in `REQUIRED_SOURCE_CONSTANT_IDS` or `NON_REQUIRED_SOURCE_CONSTANTS`; `probes/probe-market-path.ts` shows the empirical std 2.897% and lag-1 0.8836 exactly matching those literals.
- **Fix:** move `common_volatility_bps`, `crop_volatility_bps`, `mean_reversion`, `pre_harvest_premium_pct`, `harvest_discount_pct` and `pre_harvest_peak_day`/`harvest_peak_day` into the markets/crop catalog (or a `PROVISIONAL_REGISTER` row with a source-register entry and a calibration band), and have `stepMarketPrices`/`seasonalMarketFactor` read the catalog profile. This is the exact seam named in the prompt ("volatility bands ... are code-literal constants with no provenance register").

### F2 — Medium — Spot proceeds are capped at the lot's stored book value, so the strongest seasonal close is not payable

- **Where:** `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (line 645; cap at lines 878-882: `Math.min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents)`), with the booked value stamped at harvest by `src/farmbench/engine/crop-completion-harvest.ts:1550`.
- **Live chain:** `sell_spot` (`markets-tool-sell-spot.ts:700`) → `settledLotPriceCents` → `sellSpotLot` (`markets.ts:951`). `get_spot_quote` (`quotes.ts:110`) uses `spotQuoteForLot` (`markets.ts:860`) which calls the same helper.
- **Evidence (`--seed 1`, dispatcher):** day 117/118 quote 514c and day 300 quote 469c both settle `grossRevenueCents = 46_000` on a 100 bu lot booked at 460c; `probes/probe-pulse-sale.ts` reports `versusBase460Cents: 0` for the strongestQuoteDay.
- **Fix (choose one):**
  1. if anti-mint is the invariant, publish `maxPayableCentsPerUnit` on `get_spot_quote` and `sell_spot` and state the book-value cap in the `sell_spot` description so an agent can price the ceiling; or
  2. mark stored grain lots to the last close in the Night storage pass (or at `get_spot_quote`) so the book value tracks the market, keeping the cap as `min(book, quote)` without clipping legitimate price gains.
- **Note:** this is deliberate per `tests/unit/anti-mint.test.ts` and prompt 29; it is ranked Medium only because it bounds this lens's "sell into the strongest close" premise.

### F3 — Medium — `place_limit_order.priceCents` is published `readOnly`, breaking target-price timing

- **Where:** generated input schema for `place_limit_order` (`exportToolSchemas()` in `src/farmbench/tools/registry.ts`); the handler requires `priceCents` via `numberArg(input, 'priceCents', ...)`.
- **Evidence (`probes/probe-limit-order-schema.ts`, `--seed 1`):**
  - `publishedPriceCentsSchema: { "type": "number", "readOnly": true }`;
  - a schema-following `place_limit_order({})` returns `VALIDATION_ERROR`.
- **Fix:** stop emitting `readOnly: true` for an argument the handler consumes (input-schema generation for `place_limit_order`), and add a regression assertion that every key the handler reads is not marked readOnly.
- **Related:** `probes/probe-limit-order-id.ts` confirms the id-collision risk is fixed (`SCHED-0-1-0003` vs `SCHED-2`).

### F4 — Low — `BASE_PRICES_CENTS` is a dead alias with no runtime caller

- **Where:** `src/farmbench/engine/markets.ts:472` (`BASE_PRICES_CENTS`), built from `DEFAULT_PRICE_PROFILES`; `lat.md/events-markets.md#Markets and prices` names it as the no-catalog fallback.
- **Evidence:** `rg -n "BASE_PRICES_CENTS" src/farmbench` returns only the declaration, the provenance citation string and the API manifest; `createMarketState` reads `DEFAULT_PRICE_PROFILES` directly.
- **Fix:** either use `BASE_PRICES_CENTS` in `createMarketState`/`DEFAULT_PRICE_PROFILES` as the single fallback map, or remove it and correct the `lat.md` reference.

### F5 — Low — Catalog `base_price.unit` is not carried into `MarketPriceProfile`

- **Where:** `src/farmbench/engine/scenario.ts:637` (`marketBasePrices` drops the catalog unit); `src/farmbench/engine/markets.ts#createMarketState` merges only `basePriceCents`; `marketPriceUnit` (`markets.ts:329`) falls back to `MARKET_PRICE_UNITS` then `'bu'`.
- **Evidence (`probes/probe-market-path.ts`, `--seed 1`):** `quoteUnitsAfterCreateMarketState` returns `bu` for `pumpkin`, `dry_bean`, `potato`, `sugar_beet`, `alfalfa` whose catalog units are `lb`/`cwt`/`t`; only `sunflower` (hardcoded) and `cut_flowers` are right.
- **Live chain:** `marketPriceForLot` (`markets.ts:670`) returns 0 when the lot unit does not equal `marketPriceUnit`; today it is reached only for flower lots (`observe-views.ts:1675`), but any value-unit lot quote would silently zero.
- **Fix:** have `scenario.ts` pass `crop.base_price.unit` into the profile (extend `createMarketState`/`MarketPriceProfile` with `unit`), or derive `MARKET_PRICE_UNITS` from the crop catalog.

### F6 — Low — `priceCentsPerUnit` means two different things in `get_spot_quote` and `sell_spot`

- **Where:** `get_spot_quote` (`quotes.ts:110` → `spotQuoteForLot`) returns `priceCentsPerUnit` = settled (book-capped) price and `marketPriceCentsPerUnit` = raw quote; `sell_spot` (`markets-tool-sell-spot.ts:900+`) returns `priceCentsPerUnit` = raw quote (469) and `effectivePriceCentsPerUnit` = settled price (460).
- **Evidence (`--seed 1` dispatcher, day 300):** `sell_spot` returned `{ priceCentsPerUnit: 469, effectivePriceCentsPerUnit: 460, grossRevenueCents: 46000 }`, while the quote tool's field of the same name is 460.
- **Fix:** rename `sell_spot`'s quote field to `marketQuoteCentsPerUnit` (or align `get_spot_quote`'s names) so an agent computing `gross = priceCentsPerUnit * quantity` cannot overstate proceeds.

### F7 — Low — `get_market_prices` returns the full `MarketState` with no filter/paging and lacks `readOnly: true`

- **Where:** `src/farmbench/tools/registry/observe.ts:961`.
- **Evidence:** returns keys `pricesCents`, `priceProfiles`, `priceProvenance`, `basePricesCents`, and after day 1 `closeHistory` grows to 3,650 records (`MARKET_CLOSE_HISTORY_LIMIT`, `markets.ts:38`); the definition omits `readOnly: true` while `get_fields`, `get_inventory`, etc. set it.
- **Fix:** add a `crop` filter and a `historyLimit` (default small), mark `readOnly: true`, and mention `lastClose`/`priceProfiles` in the description.

### F8 — Information — Corn seasonal peak days predate the catalog harvest window

- **Where:** `DEFAULT_PRICE_PROFILES.corn` (`markets.ts:351-358`, peaks 150/225) vs `src/farmbench/catalog/data/crops/corn.json#harvest.window` (Sep 20–Nov 10 ≈ days 263–314).
- **Evidence (seed-independent):** `seasonalMarketFactor('corn', 225) = 0.9100`, at harvest opening day 263 = `0.9444`, day 300 = `0.9887`.
- **Fix:** derive peak days from the crop catalog harvest window (peak = a few days before/at window start) rather than hardcoding 225.

### F9 — Information — the evening close is one day behind the quote traded during evening

- **Where:** `src/farmbench/engine/tick.ts#runTick` passes the pre-advance clock as `completedClock`; `createMarketSystem` steps on `completedClock.phase === 'evening'` (`market-system.ts:489`).
- **Evidence (`--seed 1` live session):** two `end_phase` calls put the clock at day-1 evening with corn still 460 and `lastClose: null`; a third call closes day 1 (`lastClose.day = 1`, corn 462). During day 2 evening the quote is the day-1 close.
- **Fix:** document the close-lag in the `sell_spot`/`get_market_prices` description (the observation already publishes `quoteAgeDays`).

### F10 — Information — the year-1 pre-harvest pulse is unreachable and a timing-only farm cannot complete 365 days

- **Where:** opening `INVENTORY` (`scenario.ts:180-203`) has no crop lots; the unmanaged full-year probe stopped at day 328 (`isBankrupt` returns before `runTick`, `facade.ts:endPhase`).
- **Evidence:** `--seed 1` full-year probe `finalClock.day = 328`; the corn harvest window is day 263–314, after the day-150 pre-harvest pulse.
- **Fix (scope, not a market defect):** the seasonal-price-path persona needs a working crop plan and cost cover to reach its sell window; document that year-1 timing is post-harvest only and that multi-year runs unlock the pre-harvest pulse.

## Zero-caller check for helpers named in the docs

| Helper | Live caller | Status |
|---|---|---|
| `seasonalMarketFactor` | `stepMarketPrices` (`markets.ts:628,644`), `futuresQuoteCents` (`:736,738`) | live |
| `stepMarketPrices` | `createMarketSystem` (`market-system.ts:489`) | live |
| `createMarketState` | `scenario.ts:775` and many tool reads | live |
| `marketPrice` | `sell_spot` quote, `observe`, `fsa`, `lease-engine`, `market-advice`, futures | live |
| `createMarketSystem` | `createStandardSystems` (`systems.ts:278`) → `createSession` (`dispatcher.ts:479`) | live |
| `recordMarketClose` | `createMarketSystem` (`market-system.ts:533`), `market-rhythm.ts:265` | live |
| `marketPriceForLot` | `flower-enterprise.ts:557`, `observe-views.ts:1675` | live |
| `spotQuoteForLot` | `get_spot_quote`, `sell_spot`, `sellSpotLot` | live |
| `sellSpot` / `sellSpotLot` | `sell_spot`, `sell_product` | live |
| `applyDeliveryWindowMisses` | `createMarketSystem` (`market-system.ts:573`) | live |
| `BASE_PRICES_CENTS` | none | **dead alias (F4)** |
| `DEFAULT_PRICE_PROFILES` | `createMarketState`, `stepMarketPrices`, `marketPriceUnit` | live |
| `MARKET_BASE_PRICE_FALLBACK_PROVENANCE` | `createMarketState`, `marketPriceProvenance` | live |
