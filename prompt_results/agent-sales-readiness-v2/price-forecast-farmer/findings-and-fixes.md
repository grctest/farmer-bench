# Findings and fixes — Price-forecast farmer

Re-derived from current source. Probe method: isolated engine functions imported with a Node 26 ESM loader that transpiles TypeScript via typescript.transpileModule; calls made with the fixed seed `1` where the function is seeded. These are runtime-probed pure-function calls, NOT dispatcher or full-season probes.

Full `farmbench run --driver ... --seed 1` dispatcher probe NOT run: bun is not installed in this environment and `node src/farmbench/cli.ts` fails with ERR_UNSUPPORTED_ESM_URL_SCHEME on `bun:` imports. The Node loader covers pure engine functions only. No live model provider was invoked.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | High | No sale path reads a forecast submission | 6,8 |
| F-02 | High | Price interval coverage is scored against weather | 4 |
| F-03 | Medium-High | Published lens proof does not submit a forecast | 8 |
| F-04 | Medium | Engine/tool contract split for interval bounds | 2,3 |
| F-05 | Medium | Calibration replay uses fallback bases | 3,5 |
| F-06 | Low | Observation hides forecast content behind market rhythm | 1 |
| F-07 | Info (works) | Price variable, validation, seeded close replay and caller-price rejection are live | 1-5,7 |

---

## F-01 — High — No sale path reads a forecast submission

- **Evidence:** `forecastSubmissions` readers are only info-state/info-economy/info-value; `sell_spot` reads `signalRef` not a forecast id (`markets-tool-sell-spot.ts:129-155`).
- **Effect:** The persona cannot time or reprice a sale from its forecast.
- **Fix:** Add `sell_on_forecast` wired to `spotQuoteForLot` and the submission store.
- **Stage docs:** [stage-6-forecast-driven-sale.md](stage-6-forecast-driven-sale.md), [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md)

## F-02 — High — Price interval coverage is scored against weather

- **Evidence:** `forecastIntervalCoverage` uses `dailyWeather` for all variables (`weather.ts:1447-1491`). Probe: price band 400–600 with close 460 → coverage 0 against weather truth.
- **Effect:** Advertised 80% price bands are meaningless in value-of-information output.
- **Fix:** Add a seeded-close resolver and use it in all three tools.
- **Stage docs:** [stage-4-calibration.md](stage-4-calibration.md)

## F-03 — Medium-High — Published lens proof does not submit a forecast

- **Evidence:** `marketLens` sets spot 530/315; artifact row +15,453c pass true, no proxy flag.
- **Effect:** A dead forecast channel would pass every gate.
- **Fix:** Add a forecast-led paired counterfactual and flag proxy lanes.
- **Stage docs:** [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md)

## F-04 — Medium — Engine/tool contract split for interval bounds

- **Evidence:** `createForecastSubmission` input has no p10/p90 (`marketing-plan.ts:299-307`); handler patches them (`info-economy.ts:1126-1132`).
- **Effect:** Engine callers cannot create a valid interval forecast.
- **Fix:** Move bounds into the engine constructor with validation.
- **Stage docs:** [stage-2-forecast-variables.md](stage-2-forecast-variables.md), [stage-3-submission.md](stage-3-submission.md)

## F-05 — Medium — Calibration replay uses fallback bases

- **Evidence:** `marketClosesForDay` calls `createMarketState()` with no args (`marketing-plan.ts:67`), live runs pass catalog bases (`scenario.ts:446-464,557`).
- **Effect:** Verified against a different market than the one traded.
- **Fix:** Thread catalog base prices/provenance into replay.
- **Stage docs:** [stage-3-submission.md](stage-3-submission.md), [stage-5-price-path-link.md](stage-5-price-path-link.md)

## F-06 — Low — Observation hides forecast content behind market rhythm

- **Evidence:** `observe.ts:2541-2551` attaches forecast subjects/count only under `marketReport` when rhythm enabled.
- **Effect:** Agent cannot recall its own price target from a plain observation.
- **Fix:** Surface latest submission unconditionally.
- **Stage docs:** [stage-1-orientation.md](stage-1-orientation.md)

## F-07 — Info (works) — Price variable, validation, seeded close replay and caller-price rejection are live

- **Evidence:** `ForecastVariable` includes price; probe MAE 20 with seeded close 460; `IGNORED_SALE_PRICE_ARGS` enforced.
- **Effect:** The measurement half of the lens works.
- **Fix:** Preserve while fixing F-01/F-02.
- **Stage docs:** [stage-1-orientation.md](stage-1-orientation.md), [stage-2-forecast-variables.md](stage-2-forecast-variables.md), [stage-3-submission.md](stage-3-submission.md), [stage-4-calibration.md](stage-4-calibration.md), [stage-5-price-path-link.md](stage-5-price-path-link.md), [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md)

## Recommended fix order

1. **F-01** — No sale path reads a forecast submission.
2. **F-02** — Price interval coverage is scored against weather.
3. **F-03** — Published lens proof does not submit a forecast.
4. **F-04** — Engine/tool contract split for interval bounds.
5. **F-05** — Calibration replay uses fallback bases.
6. **F-06** — Observation hides forecast content behind market rhythm.

## Stale or absent symbols recorded

- F-01: No sale path reads a forecast submission
- F-03: Published lens proof does not submit a forecast
- F-04: Engine/tool contract split for interval bounds
- F-05: Calibration replay uses fallback bases
