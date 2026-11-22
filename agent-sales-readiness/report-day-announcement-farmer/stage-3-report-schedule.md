# Stage 3 — Report schedule

`MARKET_REPORTS` does define exactly four fixed report days with published volatility bands, matching the design docs. The critical defect is that one of the four — the day-210 livestock report — cannot move any price because its products have no keys in market state; it only emits a misleading "moved prices" notice. Two crop reports also fall before the first harvest, so a crop-only agent can watch but not trade them.

## What works

- `MARKET_REPORTS` is a frozen four-element array: `planting_intentions` day 90 (corn/soybean, 90 bps), `crop_progress` day 190 (corn/soybean, 120 bps), `supply_demand` day 250 (corn/soybean/wheat, 180 bps), and `livestock_on_feed` day 210 (cattle/hog, 140 bps) (`src/farmbench/engine/market-rhythm.ts#MARKET_REPORTS:12-27`). Bands are bounded and finite. [[lat.md/events-markets#Market report rhythm]]
- Report matching uses the absolute crop-year coordinate: `report.day === clock.day` with a per-year id `${report.id}@${clock.yearIndex}` preventing double application (`market-rhythm.ts:85-89, 111-114`). A committed test asserts one application per year and idempotence within a year (`tests/unit/engine/market-rhythm.test.ts:41-75`).
- The schedule is agent-readable through `manage_markets calendar` (`registry/market-rhythm.ts:46-54`) and pre-report alerts are emitted for reports due within seven days (`market-rhythm.ts:165-187`). [[lat.md/tools#Observations]]

## What is broken or missing for an AI agent

- **F-01 — the livestock report is notice-only.** Day 210 lists `['cattle','hog']` (`market-rhythm.ts:26`), but `advanceMarketRhythmNight` maps each crop through `marketCrop` and reads `prices[key]` (`:100-102`). Market prices are built solely from crop profiles and catalog crop base prices (`src/farmbench/engine/markets.ts#DEFAULT_PRICE_PROFILES:116-182`; `src/farmbench/engine/scenario.ts:328-336`), so there is no `prices['cattle']` or `prices['hog']`. The `current === undefined` branch `continue`s: no price mutation, yet `appliedReports` is updated and a `MARKET_REPORT` notice states `Scheduled livestock_on_feed moved prices` (`:117-127`). One quarter of the advertised calendar is cosmetic and actively misleading.
- **F-02 — two crop reports precede the harvest.** Corn/soybean peak harvest day is 225 (`markets.ts:117-126`) and opening inventory contains only diesel, layer ration, and straw bedding (`scenario.ts#INVENTORY:82-103`), with no grain lots. Days 90 and 190 therefore fire before a crop-only agent has anything to sell; `sell_spot` would return `INVALID_SALE` from `sellSpotLot` for lack of inventory (`markets.ts:409-418`). Only day 250 (after the corn/soybean harvest and wheat harvest day 130) is reliably tradable.
- **`cashBidCents` is similarly crop-only.** A `bid` call for `cattle`/`hog` returns `null` because it reads the same missing key (`market-rhythm.ts:137-138`), so the tool cannot even price the Livestock report's products.

## How to fix

- Either add `cattle`/`hog` price keys to `DEFAULT_PRICE_PROFILES` (and catalog-derived base prices) so the day-210 step reaches a real quote, or remove/replace that report with a crop report and stop emitting the false "moved prices" notice for no-op products.
- Make `advanceMarketRhythmNight` skip notice emission for reports whose products had no matching price key, and expose a `movedProducts` list in the notice/tool data.
- Re-time or extend the early reports (add wheat on day 190, or add a stored-grain carryover lot at scenario setup) so at least two reports per year are tradable by a crop-only agent.

## Evidence

Source-verified: `market-rhythm.ts:12-27,85-114,117-127,137-138,165-187`; `markets.ts:116-182,409-418`; `scenario.ts:82-103,328-336`; `registry/market-rhythm.ts:46-62`; `tests/unit/engine/market-rhythm.test.ts:41-75`. Runtime dispatcher probe unavailable (environment EIO), see folder README.
