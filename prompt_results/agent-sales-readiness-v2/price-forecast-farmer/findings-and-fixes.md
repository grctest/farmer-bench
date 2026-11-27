# Findings and fixes — price-forecast farmer

Original v2 re-derivation from current source. Every section-4 symbol was opened and its callers traced (with retries around intermittent 9p EIO). The intended `--seed 1` dispatcher/driver probe could not run: all available bun binaries failed with `EIO reading ...` / `Input/output error` / missing paths; direct source reads intermittently raised `FileSystem.stat/open` EIO and were retried. No live model provider was invoked; profit evidence rests on `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage docs in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **High** | No sale path reads a forecast submission; forecast cannot time or reprice a sale. | 6, 8 |
| F-02 | Medium-High | Price interval coverage is invalid: weather-only resolver; `get_value_of_information` scores price bands against weather. | 3, 4 |
| F-03 | Medium-High | Marketing-plan target price is stored/validated but never scored or used in a sale. | 6 |
| F-04 | Medium | Forecast state not observable (count only, errors truncated), no enabling deadline. | 1 |
| F-05 | Medium | Generated schema cannot express `p10`/`p90`; `sell_spot` still advertises rejected `priceCents`. | 3, 7 |
| F-06 | Medium | No forecast-led driver/scenario or validity gate; no counterfactual proves an advantage. | 8 |
| F-07 | Low | Calibration replay uses fallback profiles, not the catalog-overridden live bases. | 5 |
| F-08 | Info (works) | `'price'` variable, validated submission, seeded close replay, seed threading and engine-only sale pricing are genuinely live. | all |
| F-09 | Info | Fixed-seed runtime probe unreproducible under intermittent EIO; no runtime result fabricated. | all |

---

## F-01 — High — no route from a forecast to a sale

- **Evidence:** retry-verified `forecastSubmissions` readers in `src/` are `src/farmbench/engine/info-state.ts:180`, `src/farmbench/tools/registry/info-economy.ts:165,1118,1141,1156,1196,1200` and `src/farmbench/tools/registry/info-value.ts:110,115` — all persistence/calibration/value summaries. No handler in `src/farmbench/tools/registry/markets.ts` reads a submission; the sale chain `sell_spot → counterpartySalePriceCents → sellSpotLot → ledger` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:150-160`, `src/farmbench/engine/markets.ts:528-560`) never meets it. [[lat.md/marketing-channels#Marketing plans]]
- **Effect:** the persona's edge — selling on a forecast — is inert; timing is only free agent choice, so no counterfactual can distinguish a forecast-led seller.
- **Fix:** add a `sell_on_forecast` action reading a submission + interval, comparing with `counterpartySalePriceCents`, deferring or calling `sell_spot`, and writing the submission id into the ledger memo. [[lat.md/finance#Ledger]]

## F-02 — Medium-High — price interval coverage is scored against weather

- **Evidence:** `forecastIntervalCoverage` (`src/farmbench/engine/weather.ts:1326-1365`) resolves `actual` from `dailyWeather` for every variable (`:1347-1357`). `submit_forecast` and `get_forecast_calibration` filter price submissions out before calling it (`src/farmbench/tools/registry/info-economy.ts:1151-1173,1200-1213`, scope `'weather'`), while `get_value_of_information` passes all submissions (`src/farmbench/tools/registry/info-value.ts:108-119`). [[lat.md/weather]]
- **Effect:** a price forecast's published band is either unscored or compared to temperature/precipitation, so the agent's advertised 80% interval carries no valid signal.
- **Fix:** add a resolver parameter backed by `cachedPriceResolver` (`src/farmbench/engine/marketing-plan.ts:103-119`), use it for price submissions in all three tools, and add an interval-coverage calibration band.

## F-03 — Medium-High — marketing-plan target price is inert

- **Evidence:** `targetPriceCentsPerUnit` is validated and stored (`src/farmbench/engine/marketing-plan.ts:144-159`), invariant-checked (`src/farmbench/engine/state/invariants-sensing-marketing-water.ts:269-270`) and echoed (`src/farmbench/tools/registry/info-records.ts:139`), but `evaluateMarketingPlan` (`marketing-plan.ts:224`) scores only coherence/acres/shares; no sale path reads it.
- **Effect:** the natural threshold for a forecast-led sell decision is dead data.
- **Fix:** add a target-vs-realized attainment metric to `evaluateMarketingPlan` or consume the target in the F-01 action.

## F-04 — Medium — forecast state not observable

- **Evidence:** `get_info_network` reports `forecastSubmissions: <count>` only (`src/farmbench/tools/registry/info-economy.ts:165`); `buildObservation` (`src/farmbench/engine/observe.ts:1179`) has no forecast field; `get_forecast_calibration` truncates errors unless `includeErrors` (`info-economy.ts:1214`).
- **Effect:** an agent cannot inspect its pending price targets/bands or see its accuracy signal without exact tool knowledge.
- **Fix:** project submissions (subject, target, value, bounds) into `Observation`, add a `forecast_target` deadline with `enablingTool:'submit_forecast'`, and return errors by default. [[lat.md/tools#Observations]]

## F-05 — Medium — schemas contradict handlers

- **Evidence:** `src/farmbench/tools/input-schema-fallbacks.json` key `tools.submit_forecast` has no `p10`/`p90` (parsed from artifact) although the handler reads them (`info-economy.ts:1093-1132`); key `tools.sell_spot` contains `priceCents` although the handler rejects it (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:132-144`); shared price keys are merged into every schema (`input-schema-fallbacks.ts:424-425`). [[lat.md/tool-domains#Schema fallbacks]]
- **Effect:** native tool callers cannot submit an interval and are tempted to inject a forecast-as-price that gets rejected.
- **Fix:** regenerate the JSON from handler arg surfaces; add a schema/handler parity test and an `acceptedArgs` hint on rejection.

## F-06 — Medium — no forecast-led evidence or validity gate

- **Evidence:** `docs/reference/scripted-year-baseline.json:47-336` has no forecast mechanic scenario; no forecast driver exists under `src/farmbench/runner/`; V1–V9 (`src/farmbench/validity/gates.ts`) and `CALIBRATION_BANDS` (`src/farmbench/validity/calibration.ts:309-732`) have no forecast-consequence check. Seed 1 is −470,673¢ (`:16-21`).
- **Effect:** a cosmetic forecast channel passes every published gate, and no score band rewards the strategy.
- **Fix:** add a `forecast_led` driver/baseline and a validity item failing closed unless a forecast-led seed shows a correctly-signed cash/NAV delta. [[lat.md/validity-evidence#Baselines]]

## F-07 — Low — replay uses fallback profiles

- **Evidence:** `marketClosesForDay` calls `createMarketState()` with no arguments (`src/farmbench/engine/marketing-plan.ts:67`), while live runs pass catalog base prices/provenance (`src/farmbench/engine/scenario.ts:376-398,494`).
- **Effect:** verified errors may be measured against fallback bases on catalog-overridden crops, and the agent is not told.
- **Fix:** thread catalog profiles into the replay or document the fallback in the calibration result.

## F-08 — Info (verified working, no fix required)

- `ForecastVariable` includes `'price'` (`src/farmbench/engine/info-state.ts:128-134`); `parseForecastVariable` accepts price aliases (`src/farmbench/tools/registry/info-economy.ts:225-245`); subject validation uses published profiles (`info-economy.ts:1050-1061`, `marketing-plan.ts:78-85`).
- Price calibration replays the real seeded close (`src/farmbench/engine/marketing-plan.ts:51-119,398-434`); seed threading is correct (`info-economy.ts:1144-1145,1190-1191`).
- Caller prices are rejected and engine quotes/settled values used (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:132-160`, `src/farmbench/engine/market-sale-paths.ts:101-153`).
- Four-phase/365-day clock and profitable seeds 2–3 are in place (`src/farmbench/engine/clock.ts:20`, `docs/reference/scripted-year-baseline.json:16-44`).
- **Effect:** the forecast *measurement* half of the lens is sound; only the decision/interval-evidence bridge is missing.
- **Fix:** none; preserve these paths when implementing F-01/F-02.

## F-09 — Info — fixed-seed probe unavailable

- **Evidence:** `./node_modules/.bin/bun run farmbench run --driver scripted_farm_year --seed 1` → `error: EIO reading ".../src/farmbench/cli/commands/smoke.ts"`; retries returned `Input/output error` or missing binaries. Several source reads raised `FileSystem.stat/open` EIO and were retried. No live model provider was invoked.
- **Effect:** no fresh runtime trace of a forecast submission/calibration can be reported; findings rely on source caller chains plus the committed artifact, and no probe result was fabricated.
- **Fix:** re-run `bun run farmbench run --driver scripted_farm_year --seed 1` plus a `forecast_led` probe in a healthy environment and attach the transcript to Stage 8.

## Resolved since v1

- **No price member in `ForecastVariable` (v1 F-01): fixed.** `src/farmbench/engine/info-state.ts:128-134` adds `'price'`; parser at `src/farmbench/tools/registry/info-economy.ts:225-245`.
- **Calibration weather-only (v1 F-02): fixed.** Price branch and market-close replay at `src/farmbench/engine/marketing-plan.ts:51-119,413-421`.
- **No interval accepted (v1 F-03): partly fixed.** Handler accepts/persists `p10`/`p90` at `src/farmbench/tools/registry/info-economy.ts:1093-1132`; engine constructor and generated schema still omit them (residual F-02/F-05).
- **Tool descriptions denied price forecasts (v1 F-04): fixed.** `src/farmbench/tools/registry/info-economy.ts:1025-1026,1187-1188` now describe price scoring against closes.
- **Seed mismatch (v1 F-08): fixed.** `context.seed` threaded at `src/farmbench/tools/registry/info-economy.ts:1144-1145,1190-1191`.
- **All seeds unprofitable (v1 F-11): fixed.** `docs/reference/scripted-year-baseline.json:16-44` shows seeds 2–3 profitable with checked flags.

## Recommended fix order

1. **F-01** — wire a forecast-gated sale so the lens has an edge.
2. **F-02, F-05** — make price interval coverage valid and expressible in schemas.
3. **F-03** — make the plan target price consequential.
4. **F-04** — expose forecast state and deadlines through observation.
5. **F-06, F-07** — add a forecast-led baseline/validity counterfactual and align replay bases.
6. **F-09** — re-run fixed-seed probes when I/O permits.
