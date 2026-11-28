# Findings and fixes — Price-forecast farmer

Evidence classes: **source-verified**, **runtime-probed** (Node 26 TS loader, seed 1), **committed-artifact**. No bun: no full dispatcher probe; no model provider invoked.

## Summary table
| ID | Severity | Finding | Stage | Status |
|---|---|---|---|---|
| F-01 | High | No sale path reads a forecast submission | 6,8 | OPEN |
| F-02 | High | Price interval coverage is scored against weather only | 4 | OPEN |
| F-03 | Medium-High | Published lens proof does not submit a forecast | 8 | OPEN |
| F-04 | Medium | Engine/tool contract split for interval bounds | 2,3 | OPEN |
| F-05 | Medium | Calibration replay uses fallback market bases | 3,5 | OPEN |
| F-06 | Low | Forecast subjects hidden behind market rhythm | 1 | OPEN |
| F-07 | Low | Raw schema JSON lists a rejected caller price (filtered live) | 7 | PARTIALLY FIXED |
| — | Info (works) | Price variable, validation, replayed-close scoring, caller-price rejection | 2-5,7 | VERIFIED |

---

## F-01 — High — No sale path reads a forecast submission
- **Evidence (source-verified):** `forecastSubmissions` consumers are info-state/info-economy/info-value; `sell_spot` reads only `signalRef` (`markets-tool-sell-spot.ts:129-155`); plans are intent records (`lat.md/marketing-channels.md#Marketing plans`).
- **Effect:** The persona cannot time or reprice a sale from its own forecast; the named "forecast-driven selling" loop is absent.
- **Fix:** Add a bounded `sell_on_forecast` wired through `spotQuoteForLot`, or relabel the mechanic as measurement-only.
- **Stage docs:** [stage-6-forecast-driven-sale.md](stage-6-forecast-driven-sale.md), [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md)

## F-02 — High — Price interval coverage scored against weather
- **Evidence (source-verified):** `submit_forecast` stores p10/p90 for price but filters `variable !== 'price'` for coverage and reports `intervalCoverageScope:'weather'` (`info-economy.ts:1151-1174`); `forecastIntervalCoverage` uses `dailyWeather`.
- **Effect:** Advertised 80% price bands are unscored.
- **Fix:** Add a replayed-close resolver for price coverage; report weather and price coverage separately.
- **Stage doc:** [stage-4-calibration.md](stage-4-calibration.md)

## F-03 — Medium-High — Published lens does not submit a forecast
- **Evidence (source-verified + committed-artifact):** `marketLens('price-forecast-farmer','market.corn price',530,315)`; artifact +15,453c `pass:true`, no proxy flag.
- **Effect:** A dead forecast channel passes every gate.
- **Fix:** Add a forecast-led paired counterfactual and flag proxy lanes.
- **Stage doc:** [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md)

## F-04 — Medium — Engine/tool contract split for interval bounds
- **Evidence (source-verified):** `createForecastSubmission` input lacks p10/p90 (`marketing-plan.ts:299-307`); handler patches them (`info-economy.ts:1126-1132`).
- **Effect:** Engine callers cannot create an interval forecast.
- **Fix:** Move validated bounds into the engine constructor.
- **Stage docs:** [stage-2-forecast-variables.md](stage-2-forecast-variables.md), [stage-3-submission.md](stage-3-submission.md)

## F-05 — Medium — Calibration replay uses fallback bases
- **Evidence (source-verified):** `marketClosesForDay` calls `createMarketState()` with no args (`marketing-plan.ts:67`); live runs pass catalog bases (`scenario.ts:446-464,557`).
- **Effect:** Verified against a different market than the one traded.
- **Fix:** Thread catalog base prices/provenance into replay.
- **Stage docs:** [stage-3-submission.md](stage-3-submission.md), [stage-5-price-path-link.md](stage-5-price-path-link.md)

## F-06 — Low — Forecast content hidden behind market rhythm
- **Evidence (source-verified):** `forecastSubjects` attached only under `marketReport` (`observe.ts:2650-2653`).
- **Effect:** Agent cannot recall its own price target in a plain observation.
- **Fix:** Surface latest submission unconditionally.
- **Stage doc:** [stage-1-orientation.md](stage-1-orientation.md)

## F-07 — Low — Raw schema JSON lists rejected price (PARTIALLY FIXED)
- **Evidence (source-verified + runtime-probed):** raw JSON lists `priceCents` for `sell_spot`; live filter removes it.
- **Fix:** Regenerate raw JSON from `fallbackArgKeysFor`; pin parity.

## Info (works) — Measurement half is live
- **Evidence (runtime-probed):** forecast 520 vs replayed close 470 → `MAE 50, verified 1`; price variable and crop subject validation present; caller price rejected.
- **Fix:** Preserve while fixing F-01/F-02.

## Now-fixed / removed since the prior sweep
- **Named suspect seam RESOLVED:** variables and scoring are no longer weather-only; `price` is first-class and verified against replayed `stepMarketPrices` closes. Prior "weather-only forecast" finding removed.
- `submit_forecast` / `get_forecast_calibration` are registered tools; no dead-helper claim retained.

## Recommended fix order
1. F-01 sale bridge (or relabel) → 2. F-02 price coverage → 3. F-03 lens proxy → 4. F-04 engine bounds → 5. F-05 replay bases → 6. F-06 observation → 7. F-07 schema parity.
