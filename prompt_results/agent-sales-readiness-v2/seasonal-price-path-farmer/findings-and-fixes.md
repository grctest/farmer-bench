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

---

## Implementation status (2026-12-31)

Tree state when this pass started already contained earlier parallel-audit fixes (catalog `market_profile` support, `BASE_PRICES_CENTS` removal, `place_limit_order` schema, aligned quote field names, `get_market_prices` `days`/`limit`, delivery enforcement). Each finding was re-verified against the current source before changing anything.

| # | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| F1 | Medium | Implemented and verified | `src/farmbench/catalog/market-calibration.ts#MARKET_SEASONAL_CALIBRATION` (new), `src/farmbench/engine/markets.ts` (constants read the catalog module), `src/farmbench/catalog/provisional.ts` (`MARKET_SEASONAL_CALIBRATION_ENTRIES` rows), `src/farmbench/catalog/source-register.ts` (source + non-required rows) | `tests/unit/agent-sales-readiness-v2-seasonal-price-path-farmer.test.ts` (calibration provisional/source rows); `probes/probe-market-path.ts` re-run: deterministic true, same path (min 389/max 514/mean 454.19). |
| F2 | Medium | Implemented and verified | `src/farmbench/engine/market-sale-paths.ts#SettledLotPrice` (`bookValueCentsPerUnit`, `maxPayableCentsPerUnit`), `src/farmbench/engine/markets.ts#SpotLotQuote`/`spotQuoteForLot`, `src/farmbench/tools/registry/markets-tool-sell-spot.ts` (response fields + description), `src/farmbench/tools/registry/quotes.ts` (`get_spot_quote` description) | Regression test "book-value payable ceiling": `get_spot_quote` returns `bookValueCentsPerUnit: 460`, `maxPayableCentsPerUnit === effectivePriceCentsPerUnit <= marketQuoteCentsPerUnit`. The anti-mint book cap itself is unchanged (still enforced). |
| F3 | Medium | Implemented and verified | No new source change needed in this pass (tree already had the schema fix); regression test added in `tests/unit/agent-sales-readiness-v2-seasonal-price-path-farmer.test.ts` | `probes/probe-limit-order-schema.ts`: `publishedPriceCentsSchema = { "type": "number" }` (no `readOnly`); regression test: `priceCents` is writable and a schema-following `place_limit_order({crop, quantity, priceCents})` returns `OK` and parks a row. |
| F4 | Low | Implemented and verified | `BASE_PRICES_CENTS` no longer exists in `src/farmbench` or `lat.md` (verified by `rg`); regression assertion added | `rg -n "BASE_PRICES_CENTS" src/farmbench lat.md` → no matches; test asserts the export is absent. |
| F5 | Low | Implemented and verified | `src/farmbench/engine/markets.ts#DEFAULT_PRICE_PROFILES` now fills each catalog crop's unit through `catalogProfileUnit` (`catalogBasePriceForMarket(crop).unit`); `lat.md/events-markets.md` updated | `probes/probe-market-path.ts` re-run: `quoteUnitsAfterCreateMarketState` now `pumpkin: lb, dry_bean: lb, potato: cwt, sugar_beet: t, alfalfa: t, sunflower: lb, cut_flowers: bunch`; regression test asserts each unit. |
| F6 | Low | Implemented and verified | Already aligned in tree (`get_spot_quote` and `sell_spot` both publish `marketQuoteCentsPerUnit`/`effectivePriceCentsPerUnit`, keeping `priceCentsPerUnit` as the legacy payable alias); regression test added | Regression test asserts `marketQuoteCentsPerUnit === marketPriceCentsPerUnit` and `effectivePriceCentsPerUnit === priceCentsPerUnit` on the live quote. |
| F7 | Low | Implemented and verified | `src/farmbench/tools/registry/observe.ts#get_market_prices`: `readOnly: true`, `inputSchema` with `crop`/`cropId`/`days`/`limit`, crop-scoped `pricesCents`/`basePricesCents`/`priceUnits`/`priceProfiles`/`priceProvenance`, description mentions `lastClose`/`priceProfiles`/`closeAgeDays`/`days` | Regression test: read-only tool, `get_market_prices({crop:'corn'})` scopes payload to corn; probe/description checks. |
| F8 | Information | Implemented and verified (premise corrected) | `src/farmbench/engine/markets.ts#DEFAULT_PRICE_PROFILES` harvest peaks for `canola` (158), `dry_bean` (219), `potato` (199), `pumpkin` (225), `sugar_beet` (232) moved to their catalog harvest-window midpoints; `lat.md/events-markets.md` records the March-start run-day conversion | Audit premise was wrong for corn: `core/calendar.ts#CROP_YEAR_MONTHS` starts the crop year on March 1, so Sep 20 = day 204, Nov 10 = day 255 and corn's day-225 peak (Oct 11) is inside the window. Regression test enforces every `date_range` crop's `harvestPeakDay` within its catalog harvest run-day window. |
| F9 | Information | Implemented and verified | Descriptions in `src/farmbench/tools/registry/observe.ts#get_market_prices`, `src/farmbench/tools/registry/quotes.ts#get_spot_quote`, `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sell_spot`; `lat.md/events-markets.md` | Documented that during day D evening the quote is the day-(D-1) close and `get_market_prices.closeAgeDays` reports the lag. |
| F10 | Information | Implemented and verified | Scope note in `lat.md/events-markets.md#Markets and prices` | Documented that opening inventory has no crop lots (year-1 timing is post-harvest only) and multi-year runs unlock the pre-harvest pulse. |

### Intentional behavior changes and artifact impact

- Harvest peak days changed for five specialty crops whose peaks sat outside their catalog harvest windows (`canola`, `dry_bean`, `potato`, `pumpkin`, `sugar_beet`). The primary grain/oilseed paths (corn, soybean, wheat, oats, barley, sorghum, sunflower, alfalfa) keep their existing peak days and therefore their seeded prices.
- Because `priceProfiles` is part of persisted state, `tests/golden/canary-hashes.ts` (`NOOP_GOLDEN_INITIAL_STATE_HASH`, `NOOP_GOLDEN_CANARY_HASHES`) is now stale for those five crops. Per the task guardrails the golden hashes were **not** regenerated; `catalogHash` is unchanged (no catalog JSON edited).
- `PROVISIONAL_REGISTER` and `SOURCE_REGISTER` gained seven `market-*` rows, changing `hashCatalogProvenance()` (not the catalog bundle hash).

### Verification commands run

| Command | Result |
|---|---|
| `bun test tests/unit/agent-sales-readiness-v2-seasonal-price-path-farmer.test.ts` | pass (9 tests) |
| `bun prompt_results/.../probes/probe-market-path.ts` | pass; deterministic true; `quoteUnitsAfterCreateMarketState` now lb/cwt/t |
| `bun prompt_results/.../probes/probe-limit-order-schema.ts` | `priceCents` schema `{ "type": "number" }` (no `readOnly`) |
| `bun prompt_results/.../probes/probe-limit-order-id.ts` | placed `SCHED-0-1-0003`; invariant pass |
| `bun prompt_results/.../probes/probe-spot-sale.ts` | forged price still rejected `INVALID_SALE`/`CALLER_PRICING_IGNORED`; direct engine caller price ignored. (Settlement now returns `DELIVERY_REQUIRED` because a parallel audit enabled physical delivery enforcement — not caused by this pass.) |
| `bun test tests/unit/catalog/source-register.test.ts` | pass |
| `bun test tests/unit/engine/enh-price-authority.test.ts` | 13 pass / 2 fail — pre-existing failures in this tree unrelated to this pass (`caller price attestations...` throws `sale price must be positive whole cents`; not touched by this pass) |
| `bun test tests/unit/engine/markets-finance.test.ts` | 5 pre-existing failures in this tree unrelated to this pass (stale expectations: corn target uses 500c while catalog base is 460c; delivery notice `enablingTool`/`code`; unmanaged harvest-lot test) |
| `bunx biome check <touched files>` | no errors (3 warnings pre-existing in touched files) |
| `bunx lat check` | 307 pre-existing errors across `lat.md/tests/**` and long leading paragraphs; no errors for `lat.md/events-markets.md` or `market-calibration.ts` |
