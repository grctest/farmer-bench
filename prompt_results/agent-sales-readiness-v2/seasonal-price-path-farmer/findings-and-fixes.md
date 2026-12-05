# Findings and fixes — seasonal-price-path farmer (01)

Severity-ranked. Every finding cites a file/symbol with its live-caller chain
(runtime not re-probed, per operator override). Regression tests are **proposed**
(not run): `+` = add/extend, `−` = remove/replace.

## F-01 · HIGH · Lot book-value cap truncates seasonal upside at every spot-family outlet

- **Evidence:** `settledLotPriceCents` payable =
  `min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents)` when book value
  exists (`src/farmbench/engine/market-sale-paths.ts:609-612`; book derivation
  :555-572). Harvest lots book `valueCentsPerUnit = catalogBase × settledValueFactor − dockage`
  (`src/farmbench/engine/crop-completion-harvest.ts:1349-1353`), never re-marked
  to the close. Callers: `spotQuoteForLot` (`engine/markets.ts:771-788`) →
  `sell_spot` (`tools/registry/markets-tool-sell-spot.ts:583-617`), `settle_elevator`
  (`tools/registry/logistics.ts:1707-1740`), `sell_direct`
  (`tools/registry/market-channels.ts:1078-1089`), co-op
  (`tools/registry/community.ts:652`), specialty
  (`tools/registry/markets-specialty.ts:1330-1351`).
- **Impact:** +4% pre-harvest pulse (and any close above catalog base × factor)
  pays $0 extra at spot; only downside avoidance works. The prompt's core thesis
  fails economically at the primary outlet.
- **Exact fix:** in `settledLotPriceCents` (`market-sale-paths.ts`), when
  `marketPriceCentsPerUnit` is supplied from the live close, set
  `payable = gradeAdjustedMarketPriceCents` (keep `settledValueCentsPerUnit` as
  reported cost basis). If a cost-basis cap is intended for specific outlets,
  gate it behind an explicit input flag instead of applying it universally.
- **Proposed regression (+):** lot booked 460c/bu, close 550c, US No.1 →
  `spotQuoteForLot(...).priceCentsPerUnit === 550` (standing neutral) and
  `sell_spot` revenue = 550×qty; (−) replace any test asserting book-capped
  payable on a rising close.

## F-02 · HIGH · Night limit fills settle at raw close, bypassing grade/book/standing

- **Evidence:** `settleLimitOrdersNight` fills at `quoteCents = marketPrice(market, crop)`
  (`src/farmbench/engine/market-system.ts:1579,1599-1606`) and passes it to
  `sellSpotLot` (`:1631-1642`); `sellSpotLot` accepts any price ≤2× authoritative
  (`engine/markets.ts:872-879`), where authoritative already includes grade +
  standing + book cap. Live caller: `createMarketSystem` night branch
  (`market-system.ts:435`).
- **Impact:** same lot, same day: limit fill can pay raw close while `sell_spot`
  pays capped grade-adjusted price — an arbitrage outlet and a grade-discount
  bypass (up to 2× auth).
- **Exact fix:** in `settleLimitOrdersNight`, fill price =
  `spotQuoteForLot(next, lot.id, COUNTERPARTY.elevator).priceCentsPerUnit`
  (threshold comparison stays against raw close or switches consistently);
  keep drying/shrink handling from `limitOrderFillHandling` (`:1349-1513`).
- **Proposed regression (+):** discounted-grade lot with limit below close →
  fill revenue equals `sell_spot` revenue for same lot/day; (−) any test
  expecting raw-close fills.

## F-03 · MEDIUM · Peak days / volatility / pulse constants are unregistered code literals

- **Evidence:** `DEFAULT_PRICE_PROFILES` (`engine/markets.ts:254-363`),
  `COMMON_DAILY_VOLATILITY/CROP_DAILY_VOLATILITY/DAILY_MEAN_REVERSION/
  PRE_HARVEST_PREMIUM/HARVEST_DISCOUNT` (`:375-379`). No rows in
  `catalog/source-register.ts` (`REQUIRED_SOURCE_CONSTANT_IDS`) or
  `catalog/provisional.ts` (grep: no base-price/peak/volatility constants).
  Base *values* are catalog-wired (`engine/scenario.ts:640-667,779`) — the split
  is the finding.
- **Exact fix:** add constant ids (e.g. `market-corn-pre-harvest-peak-day`,
  `market-daily-volatility`, …) to `SOURCE_REGISTER` +
  `REQUIRED_SOURCE_CONSTANT_IDS` with `assertProvisionalCoverage`, or move peaks
  into crop catalog JSON `provenance`-adjacent fields read by `createMarketState`.
  Sync note in `markets.ts:249-253` already admits "provisional code literals".
- **Proposed regression (+):** provenance-coverage test fails if a
  `DEFAULT_PRICE_PROFILES` entry lacks a register row; (−) none.

## F-04 · LOW · No seasonal-factor / next-pulse readout

- **Evidence:** `get_market_prices` returns raw state only
  (`tools/registry/observe.ts:897-901`); `seasonalMarketFactor` has no tool
  projection (grep: only engine futures/step callers).
- **Exact fix:** in `get_market_prices` invoke, add per-crop
  `{ seasonalFactor: seasonalMarketFactor(crop, clock.day, profiles), nextPulseDay }`
  computed from `priceProfiles`. Read-only; no hash impact.
- **Proposed regression (+):** seed-1 day-150 corn payload shows factor ≈1.04
  before any sale.

## F-05 · LOW · `catalog/markets.json` is channel data, not a price domain (doc drift risk)

- **Evidence:** `catalog/markets.ts:13-72` loads channels/processors; file has no
  price fields (`catalog/data/markets/markets.json`). Lat already states engine
  owns pricing (`lat.md/catalog-domains.md:35`).
- **Exact fix:** none technical; keep lat sentence and add "no prices in this
  domain" to the `loadMarketCatalog` doc comment (`catalog/markets.ts:12`).
- **Proposed regression (−):** none.
