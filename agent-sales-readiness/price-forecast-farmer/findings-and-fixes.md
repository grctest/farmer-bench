# Findings and fixes — price-forecast farmer

Severity-ranked findings from a source-verified audit of the documented price-forecast / forecast-driven-selling loop. Every section-4 symbol was opened in source and its callers traced across `src/farmbench/` (engine, tool registries, simulation, observation, schema fallbacks) and the committed reference artifact. Intended fixed-seed dispatcher/driver probes (`--seed 1`) could not run: the environment injects `EIO reading ...` / `FileSystem.stat` / `Input/output error` on many `src/**` files; `/home/opencode/bun` reports v1.4.4 but `bun src/farmbench/cli.ts --help` exits with `error loading current directory` / `CouldntReadCurrentDirectory`. No live model provider was used. Profit findings rest on `docs/reference/scripted-year-baseline.json`. Every finding cites a file/symbol pair with its live-caller chain rather than an unrun probe. Cross-references point to the stage documents in this folder.

Severity key: **Critical** = the documented mechanic does not exist; **High** = it exists but cannot change the outcome; **Medium** = discoverability, consistency or enforcement defect that would corrupt a future fix.

---

## F-01 (Critical) — `ForecastVariable` has no price member

**Intent.** [[lat.md/marketing-channels#Marketing plans]]: `createForecastSubmission` "captures price forecasts for later error analysis"; the persona submits a *price* forecast.

**Observed reality.** `src/farmbench/engine/info-state.ts:127-132` defines `ForecastVariable = 'tMaxC' | 'tMinC' | 'precipMm' | 'rainProbability'`. No market/price member exists. The boundary parser `parseForecastVariable` (`src/farmbench/tools/registry/info-economy.ts:222-238`) accepts only these four (plus aliases), and `submit_forecast` returns `VALIDATION_ERROR` for anything else (`:1025-1035`, reason at `:1032`). The engine validator checks only weather ranges (`marketing-plan.ts:229-245`).

**Live-caller chain.** `submit_forecast` (`info-economy.ts:1008`) → `parseForecastVariable` (`:1022`) → `createForecastSubmission` (`:1069`) → `info.forecastSubmissions` (`:1084-1095`) → `forecastCalibrationReport` (`:1100`) — all typed to the weather-only union.

**Fix.** Extend `ForecastVariable` in `info-state.ts:128-132` with a price member (e.g. `'marketCloseCents'`), add a `crop` field to `ForecastSubmission` (`:134-142`), add a positive-integer cents check in `createForecastSubmission` (`marketing-plan.ts:226-245`), and add `price`/`market_close`/`close_cents` aliases in `parseForecastVariable` (`info-economy.ts:222-238`) plus the handler error text (`:1032`). Update `ForecastErrorRecord.variable` (`marketing-plan.ts:259`) accordingly. Stage 2.

## F-02 (Critical) — Calibration scores weather, never the market close

**Intent.** Forecast accuracy should be error against the seeded price path the agent predicts ([[lat.md/events-markets#Markets and prices]], [[lat.md/validity#Calibration and performance]]).

**Observed reality.** `forecastCalibrationReport` (`src/farmbench/engine/marketing-plan.ts:282-369`) derives `actualValue` solely from `dailyWeather(seed, submission.targetDay)` (`:294-304`); no import or reference to `marketPrice`, `stepMarketPrices`, `pricesCents` or `lastClose` exists. MAE/RMSE/bias/Brier (`:324-368`) are weather metrics. The tool descriptions confirm it (`info-economy.ts:1117-1118`).

**Live-caller chain.** `get_forecast_calibration` (`info-economy.ts:1113-1140`), `get_info_value` (`tools/registry/info-value.ts:107-111`), `submit_forecast` (`:1100-1104`) → all call the same weather-only function.

**Fix.** Give `forecastCalibrationReport` access to a committed close series keyed by `(crop, yearIndex, day)` (new helper beside `stepMarketPrices` in `markets.ts`, or read `MarketPriceProfile`/`lastClose` from state); for price submissions set `actualValue = closeCents(crop, targetYearIndex, targetDay)`; keep the weather branch for weather variables. Add interval coverage/width metrics once F-03 lands. Stage 4.

## F-03 (Critical) — No interval is accepted, stored or surfaced

**Intent.** [[lat.md/weather#Forecasts]]: forecasts "carry intervals and confidence so agents can plan under uncertainty"; the persona submits price forecasts *with intervals*.

**Observed reality.** `ForecastSubmission` carries only `value` (`info-state.ts:134-142`), `createForecastSubmission` returns only `value` (`marketing-plan.ts:246-253`), and no `lower`/`upper`/`interval` key exists in `ALL_TOOL_ARG_KEYS` / `COMMON_TOOL_ARG_KEYS` (`tools/input-schema-fallbacks.ts:104-237`) or `toolArgSchema` (`:253-264`). The `submit_forecast` fallback keys include `variable`/`value`/`targetDay` but no bound.

**Live-caller chain.** `submit_forecast` (schema keys from `TOOL_ARG_KEYS_BY_NAME['submit_forecast']`) → `createForecastSubmission` (`:1069-1076`) → persisted record (`:1084-1095`) → `get_forecast_calibration` (`:1113-1140`) — none can carry or score an interval.

**Fix.** Add `lower`/`upper` (or `intervalCents`) to `ForecastSubmission` and validate `lower <= value <= upper` in `createForecastSubmission`; read them in the `submit_forecast` handler; add the keys to `V3_HANDLER_ARG_KEYS` (`input-schema-fallbacks.ts:16-102`) and regenerate `input-schema-fallbacks.json`; add an interval-coverage metric in calibration (F-02). Stage 3.

## F-04 (High) — Docs promise price forecasts the tool explicitly denies

**Intent.** [[lat.md/marketing-channels#Marketing plans]] line 29 says `createForecastSubmission` "captures price forecasts for later error analysis."

**Observed reality.** The registered tool description says the opposite: forecasts are "scored later against the deterministic weather record and never change farm physics" (`info-economy.ts:1012-1013`); `get_forecast_calibration` says "rain probabilities" (`:1117-1118`). An agent following the docs will attempt a price forecast and receive `VALIDATION_ERROR`.

**Fix.** After F-01–F-03 land, rewrite the `lat.md/marketing-channels#Marketing plans` paragraph and both tool descriptions to state the now-true price/interval semantics, with source-symbol links. Until then, change the doc to "captures weather forecasts" so the published contract is not false. Stage 2.

## F-05 (High) — No route from a forecast to a timed or repriced sale

**Intent.** Prompt §2: the agent "sells when the forecast favours a later or earlier date."

**Observed reality.** No sale handler in `src/farmbench/tools/registry/markets.ts` (`sell_spot:160`, `place_limit_order:763`, `sign_marketing_contract:793`, `price_hta:927`, `sell_forage:945`, `sell_product:1033`, `buy_futures:1183`, `close_position:1292`) reads `info.forecastSubmissions`, `state.forecasts`, a submission id/variable/value/interval, or the plan target price. `state.forecasts` is otherwise only touched by `assertForecasts` (`invariants-sensing-marketing-water.ts:75`). Timing exists only as the agent's free choice of when to call `sell_spot`; no system-enforced forecast decision exists.

**Live-caller chain.** `submit_forecast` → state writes only (`:1084-1095`); sale chain `sell_spot` → `counterpartySalePriceCents` (`markets.ts:819-833`) → `sellSpotLot` (`markets.ts:376-502`) → ledger — the two chains never meet.

**Fix.** Add a forecast-gated action (e.g. `sell_on_forecast`) that reads a price submission plus interval, compares it with the current engine quote (`counterpartySalePriceCents`), and either defers or calls the existing `sell_spot` settlement; write the submission id into the ledger memo via `postLedgerEntry` (`markets.ts:479-484`) so the delta is attributable. Stage 6.

## F-06 (High) — Marketing-plan target price is stored but never used

**Intent.** [[lat.md/marketing-channels#Marketing plans]] presents plans as intent that is scored; `targetPriceCentsPerUnit` is the natural threshold for a forecast-led sell decision.

**Observed reality.** `MarketingPlanCrop.targetPriceCentsPerUnit` (`info-state.ts:106-116`) is validated (`marketing-plan.ts:46-61`), parsed by `record_marketing_plan` (`info-economy.ts:183-215`), checked by an invariant (`invariants-sensing-marketing-water.ts:269-270`) and echoed by `info-records.ts:128` — but `evaluateMarketingPlan` (`marketing-plan.ts:126-198`) scores only acres, sale/contract shares and strategy (`:137-174`), and no sale path reads it.

**Fix.** Either (a) extend `MarketingPlanCropScore`/`evaluateMarketingPlan` (`:104-112`, `:126-198`) with a target-vs-realized-price attainment metric, or (b) have the F-05 action treat the target as a threshold validated against the engine quote. Stage 6.

## F-07 (Medium) — The agent cannot observe the forecast state it is told to maintain

**Intent.** The persona reads calibration before selling; a native tool caller needs enabling observation.

**Observed reality.** `buildObservation` (`engine/observe.ts`) has no forecast, submission, interval or price field; its only market field is `marketReport: { enabled, appliedReports }` (`:525-528`, `:1264-1271`). `get_info_network` (`tools/registry/observe.ts:1203-1213`) exposes `informationNetworkSnapshot` (`info-economy.ts:127-162`) with only `forecastSubmissions:` **count** (`:162`) and the plan/coherence evaluation (`:153-161`). `get_forecast_calibration` hides errors behind `includeErrors` (`:1123`, `:1135`).

**Fix.** Add pending/verified price submissions with target, value and bounds to `informationNetworkSnapshot` (`:127-162`) and a compact forecast/calibration alert to `buildObservation`; return calibration errors by default. [[lat.md/tool-domains#Tool domains]] Stage 1.

## F-08 (Medium) — Calibration seed differs between callers

**Intent.** Stream-addressed determinism ([[lat.md/events-markets]], [[lat.md/validity#Publication gates]]) requires one seed per session.

**Observed reality.** `submit_forecast` passes hardcoded `'farmbench'` (`info-economy.ts:1100-1104`) while `get_forecast_calibration` uses `context.seed` (`:1120-1129`) and `get_info_value` uses its seed (`info-value.ts:107-111`). With weather-only scoring this already produces inconsistent `dailyWeather`; with a price branch (F-02) it would score the wrong price path.

**Fix.** Thread `context.seed` into the `submit_forecast` calibration call (`info-economy.ts:1100-1104`), with a `'farmbench'` default only when no context is supplied. Stage 4.

## F-09 (Medium) — Generated schema advertises a price argument the handler rejects

**Intent.** Fallback schemas must describe the arguments the dispatcher accepts ([[lat.md/tool-domains#Schema fallbacks]]).

**Observed reality.** `sell_spot` rejects `priceCents` with `INVALID_SALE` ("spot price is engine-controlled", `tools/registry/markets.ts:185-194`), yet `TOOL_ARG_KEYS_BY_NAME['sell_spot']` in `input-schema-fallbacks.json` includes `priceCents` (merged by `fallbackArgKeysFor`, `input-schema-fallbacks.ts:239-247`). `COMMON_TOOL_ARG_KEYS` also lists `priceCentsPerBu` and `salePriceCentsPerKg` (`:99`, `:194`).

**Fix.** Regenerate `input-schema-fallbacks.json` to drop rejected keys (or accept-and-ignore them with a documented no-op), and add a test asserting every generated key is either read or explicitly deny-listed by its handler. Stage 7.

## F-10 (Medium) — No validity gate detects a cosmetic forecast channel

**Intent.** [[lat.md/validity]] publishes V1–V9, calibration bands, exploit bots and counterfactual comparison as evidence.

**Observed reality.** None of those gates compares outcomes with versus without price forecasts. [[lat.md/runner-scripts]] states `oracle_partial` "currently reuses the survivalist script, and no advantage gate is asserted over it because no forecast-access hook ships yet." A forecast channel with zero settlement effect passes all published gates.

**Fix.** Add a validity evidence item (and a gate id in `src/farmbench/validity/gates.ts#ValidityGateId`/`#evaluateValidityGates`) that runs two fixed-seed seasons differing only in price-forecast submissions and fails closed unless the forecast-led run shows a measurable, correctly-signed cash/NAV delta plus non-degenerate price calibration. Wire a forecast-access hook for `oracle_partial`. Stage 8.

## F-11 (High) — No forecast-led baseline; reference year unprofitable on all seeds

**Intent.** A playable forecast-led strategy should be demonstrable under a fixed seed ([[lat.md/runner-scripts]], [[lat.md/validity-evidence#Baselines]]).

**Observed reality.** `docs/reference/scripted-year-baseline.json` records `profitCents` −5,634,594 / −5,100,325 / −4,928,778 for seeds 1/2/3, `profitable: false` on all, `harvestedCropLots: 1`. There is no forecast-led driver or baseline; `README.md:3-7` and [[lat.md/validity-evidence#Baselines]] state fixed costs/yield still need external calibration and no profitability floor is enforced.

**Fix.** After F-01–F-06, add a `forecast_led` driver that submits price forecasts and executes forecast-gated sales through public tools, publish its `scripted-year-baseline`-shaped artifact, and assert a driver band (or an explicit "not yet profitable" status) so the persona's edge is measurable rather than assumed. Stage 8.

---

## Fix order

1. **F-01 + F-03** — extend variable union, submission shape and schema keys (prerequisite for everything else).
2. **F-02 + F-08** — commit close series, add price calibration branch, fix seed threading.
3. **F-05 + F-06** — wire the forecast-gated sale and plan target threshold with ledger attribution.
4. **F-07 + F-09** — observation and schema consistency, so an agent can discover and inspect the loop.
5. **F-10 + F-11** — validity gate and forecast-led baseline to prove the loop is consequential.
6. **F-04** — update docs and tool descriptions last, to describe the implemented behavior exactly.
