# 44 — Price-forecast marketer farmer: audit index

## Verdict

**Overall: Partially functional** (source-only; runtime **not re-probed**)
**Technical support:** Partially supported — orientation, information buying, forecast submission/scoring, marketing plans, report-day timing, and spot/elevator execution are all live in source, but forecast *realized prices* are scored against a replay that diverges from the live market, price advice is corn-only, and forecast accuracy itself changes nothing except a descriptive score (the only cash seam is a separate, capped advice signal).
**Economic viability:** **Not established.** No fixed-seed lane compares accurate vs inaccurate forecasts sold on a report day (historical PFM-08, still open in current source), so persona profitability cannot be claimed.

Method: manual source trace only (read/glob/grep/lat_locate). No bash, tests, lint, typecheck, `lat check`, or provider run. Claims labelled **source-verified** / **historical** / **committed-artifact**. Evidence basis: no runtime probe — seed/ruleset/opening/horizon recorded as "not probed; 365-day design horizon". Design docs read (selective offsets): `lat.md/marketing-channels.md`, `events-markets.md`, `information-programs.md`, `finance.md`, `finance-night.md`, `weather.md`, `tool-catalog.md`, `tool-plumbing.md`, `scoring.md`, root `README.md`, `CHANGELOG.md`.

## Files

| File | Stage (prompt §3) |
|---|---|
| `01-orientation.md` | get_market_prices, manage_markets calendar/bid/weight, get_observation |
| `02-information.md` | get_advice topic=price, buy_sensor, subscribe, get_subscriptions, get_value_of_information |
| `03-forecasts.md` | submit_forecast variable=price, get_forecast_calibration |
| `04-marketing-plans.md` | record_marketing_plan / set_marketing_plan, get_marketing_plan |
| `05-timing.md` | manage_markets enable, advanceMarketRhythmNight, stepMarketPrices, seasonalMarketFactor |
| `06-execution.md` | sell_spot, sign_marketing_contract, schedule_delivery, haul_load, settle_elevator, direct |
| `07-profit.md` | spend vs sale price vs freight/queue/dockage vs cash/NAV reconciliation |
| `findings-and-fixes.md` | severity-ranked findings + exact fixes + regressions |
| `verification.md` | verification scope and limits |

## Top findings

1. **High** — Forecast realized prices replay the wrong market: `marketClosesForDay` rebuilds from `createMarketState()` defaults, ignoring catalog base prices used live (`scenario.ts:779`) and ignoring Night report-day steps. Calibration can score a forecast "wrong" against a price the agent never faced.
2. **High (historical PFM-08, still open)** — The `price-forecast-farmer` lens is a synthetic opening-price transform (530 vs 315), not an accurate-vs-inaccurate forecast + report-day sale lane; forecast accuracy has no settlement effect beyond ≥1%-capped advice signal on corn.
3. **Medium** — Price advice truth is hard-coded corn (`adviceTopicTruth`, `info-advice.ts` price branch) while price forecasts accept every profiled crop.
4. **Medium** — Report steps write `pricesCents` only; the next `stepMarketPrices` close reads `basePricesCents`, erasing the report effect at the following evening close, and replay never applies reports at all.
5. **Historical, resolved in current source** — PFM-07: `buildObservation` now projects `forecastSubjects/forecastCount/forecastSpreadPct` (`observe.ts:2155-2157,3152-3154`); price-subject validation, plan alias parity, and caller-price rejection are present in source.

Gate summary: Exposed Partial (several entries rely on generated schemas); Reachable Pass mostly; Executed Pass in source; Effective **Partial/Fail** on forecast scoring + corn-only advice; Observable Partial; Settled Pass in source; Repeatable/economical Not established.
