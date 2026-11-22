# Findings and fixes — ambient-humidity aeration farmer

Severity-ranked findings from a source-verified audit of the weather-driven aeration loop. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`, the `manage_storage` dispatcher route, generated tool schemas, ledger postings, sale settlement and night automation. The intended fixed-seed dispatcher/driver probe could not run because this environment injects `EIO reading ...` / `CouldntReadCurrentDirectory` failures on all available `bun` binaries and on many `src/**` reads; no live model provider was used. Profit findings rest on the committed `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | Aeration is not weather-linked: `aerate` defaults to 20 °C / 50 % RH and no caller derives air temperature or humidity from `relativeHumidityForDay`/`weatherForRunDay`. | 2, 3 |
| F-02 | **Critical** | The four aeration control args are absent from the closed provider-facing fallback schema; dispatcher validation is inconsistent, so a schema-conformant agent cannot express weather-aware aeration. | 1, 3, 4 |
| F-03 | **High** | Heat damage is dead: `heatDamageShare` and `storageValueCents` have zero callers, no grade or discount encodes heat, and over-drying is free. | 5, 6 |
| F-04 | **High** | Weather-coupled harvest drydown helpers are test-only; neutral-humidity constants conflict (65 % documented vs 50 % used). | 2, 3 |
| F-05 | Medium-High | Dryer fuel is advisory: `dryerBatchFuelGallons` has no caller, `dry_batch` burns no fuel inventory, and three inconsistent provisional fuel estimates coexist. | 4 |
| F-06 | Medium-High | No grain-moisture/EMC/aeration view or alerts in `FieldObservation`/`buildObservation`; forecast humidity confidence is dropped when sensors narrow it. | 1 |
| F-07 | Medium | Mycotoxin dockage is real but uses a hard-coded 20 °C grain temperature and a 50-risk cliff; aeration changes moisture/grade without repricing the lot. | 6 |
| F-08 | Medium | EMC and relaxation are provisional, caller-controlled and unbounded; no aeration state is persisted; nightly dryer automation is a separate non-EMC path. | 3 |
| F-09 | **Critical** | No fixed seed is profitable and no aeration driver/scenario exists; moisture skill cannot move the published score. | 7 |
| F-10 | Info (works) | Humidity generation/forecast, real `dry_batch` and `aerate` mutation plus ledger settlement, mycotoxin grade dockage, auto dryer night effect, 1460-tick clock, dual-basis scoring. | all |

---

## F-01 — Critical — aeration is not weather-linked

- **Evidence:** `aerateGrainLot` (`src/farmbench/engine/drying.ts#aerateGrainLot:586-677`) mutates moisture only from `AerateGrainInput.airTemperatureC` and `.relativeHumidityPct` (`:577-584`). Its only production caller is `manage_storage action=aerate` (`src/farmbench/tools/registry/storage.ts:640-652`), which passes `numberArg(input,'airTemperatureC',20)` and `numberArg(input,'relativeHumidityPct',50)` (`:645,649`). The two equilibrium helpers are called only inside `aerateGrainLot` (`drying.ts:619,625`). `relativeHumidityForDay` (`weather.ts:157-188`) is consumed only by `dailyWeather` (`:142`), forecast generation (`:310-311`) and forage (`:226,275`) — never by storage/aeration.
- **Effect:** grain moisture does not drift toward ambient EMC on its own. A fixed-seed run with the defaults always targets the same 13 % (20 °C/50 % → `4+9+0`), regardless of daily weather. The persona's central claim — that ambient humidity moves grain moisture — is false without manual, out-of-band arguments.
- **Fix:** in `storage.ts`'s `aerate` branch, resolve `airTemperatureC` from `weatherForRunDay(...)` (`(tMinC+tMaxC)/2`) and `relativeHumidityPct` from the same day's `relativeHumidityPct`, keeping caller overrides but echoing `source: 'weather'|'caller'|'default'`. Add a nightly EMC pass through `src/farmbench/engine/systems.ts#createStandardSystems` and `tick.ts#CANONICAL_SYSTEM_ORDER` so stored grain drifts toward EMC without an explicit call. Add a seeded assertion that two different humidity days produce different lot moisture.

## F-02 — Critical — aeration args missing from the advertised schema

- **Evidence:** `input-schema-fallbacks.json` `tools['manage_storage']` includes `lotId`, `targetMoisturePct`, `rateCentsPerBu`, `availableHours`, `moisturePct`, `temperatureC` but **not** `airTemperatureC`, `relativeHumidityPct`, `airflowHours`, `exchangeRatePerHour`, `capacityBuPerHour` or `fuelLitresPerBu`. `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:115-237`) does not add them. `manage_storage` declares no hand-written `inputSchema` (`storage.ts:231-241`), so the closed generated schema applies (`src/farmbench/tools/registry.ts#fallbackInputSchema:233-247`, `additionalProperties:false` at `:241`). Dispatch instead uses `validationSchemaFor('storage')` (`registry.ts:388`), whose non-closed form (`:213-230`) has no `additionalProperties:false`; `validateToolArgs` (`src/farmbench/runner/tool-validation.ts:27-49`) prefers that permissive schema.
- **Effect:** a provider that honours the published schema cannot pass ambient humidity/temperature; only an out-of-band caller that ignores the schema could. No `enablingTool` hint is returned. This is the schema-level reason the aeration tech tree is unreachable for an agent. [[lat.md/tool-domains#Schema fallbacks]]
- **Fix:** add the six keys to `TOOL_ARG_KEYS_BY_NAME['manage_storage']` in `input-schema-fallbacks.json` and regenerate the JSON/TS pair, or give `manage_storage` a hand-written `inputSchema`. Align `validationSchemaFor('storage')` with the closed schema so advertised and enforced arguments agree. Add a tool-schema test asserting the aeration args are present, and include `enablingTool` in the aerate result.

## F-03 — High — heat damage is dead code

- **Evidence:** `heatDamageShare` (`drying.ts#heatDamageShare:461-473`) and `storageValueCents` (`drying.ts#storageValueCents:513-575`) appear nowhere else in `src/` or `tests/` and are absent from `src/farmbench/public/engine.ts`. `grainGradeAfterDrying` (`src/farmbench/engine/crop-quality.ts#grainGradeAfterDrying:798-807`) only regrades `'high moisture'`; `grainGradeAfterStorageDays` (`:809-825`) has no heat term; `GRADE_DISCOUNTS` (`src/farmbench/engine/market-sale-paths.ts:22-37`) has no heat-damage variant.
- **Effect:** over-drying cannot dock grade, reduce `valueCents`, or lower revenue; the 60 °C stress-crack trade-off the persona manages does not exist. [[lat.md/crop-operations#Hauling and storage]]
- **Fix:** add `dryingTempC`/`exposureHours` to `dry_batch` (schema + handler), call `heatDamageShare`, persist the share on the lot, and route it through a `heat_damaged` grade/discount or `storageValueCents` into sale settlement. Add a hot-vs-cool counterfactual asserting strictly lower revenue for the hot-dried lot.

## F-04 — High — weather-coupled harvest drydown helpers are test-only; conflicting neutral RH

- **Evidence:** `estimateFieldHarvestMoistureWithHumidityPct`, `resolveAerationHumidity`, `saturationVaporPressureKpa` and `calibratedDrydownRatePctPerDay` (`src/farmbench/engine/harvest-moisture.ts:107-207`) are imported only by `tests/unit/engine/harvest-moisture.test.ts`, `tests/unit/engine/crop-operations.test.ts` and `tests/unit/engine/calibrated-weather.test.ts`. `NEUTRAL_RELATIVE_HUMIDITY_PCT = 65` (`weather.ts:44`) is used by `resolveAerationHumidity` (`harvest-moisture.ts:207`) while `aerateGrainLot` falls back to `50` (`drying.ts:618`) and the tool passes `50` (`storage.ts:649`).
- **Effect:** [[lat.md/crop-operations#Valuation and moisture]] describes weather-integrated drydown as live, but harvest settlement never consults it; two different "neutral" humidities give different EMC targets depending on which helper an agent reads.
- **Fix:** wire the humidity-aware drydown into harvest settlement or delete it; unify the fallback on `NEUTRAL_RELATIVE_HUMIDITY_PCT` (or publish both with documented distinct meanings). Add a test that a wet-day RH changes settled harvest moisture.

## F-05 — Medium-High — dryer fuel is advisory, not consumed

- **Evidence:** `dryerBatchFuelGallons` (`drying.ts#dryerBatchFuelGallons:280-299`) and its alias `batchDryingFuelGallons` (`:304`) have no callers. `estimateDrying` uses `PROVISIONAL_FUEL_GALLONS_PER_BU_PER_POINT = 0.02` (`drying.ts:34,88-92`); the tool labels the result `fuelGallonsSource: 'generic_provisional_dryer_baseline'` (`storage.ts:1007-1009`) and only posts a flat `rateCentsPerBu` (default 8, `storage.ts:446`) storage/cash ledger entry (`:496-515`). `planDryerBatch` uses a separate `PROVISIONAL_DRYER_FUEL_LITRES_PER_BU = 0.02` (`storage.ts:120,366`); `autoGrainDrying` uses 1 ¢/bu-point (`automation-effects.ts:308,380-389`). No fuel inventory or utilities account is debited by `dry_batch`.
- **Effect:** "burn fuel only when needed" has no physical or financial consequence beyond the flat fee; three uncalibrated estimates disagree. [[lat.md/validity#Calibration and performance]]
- **Fix:** consolidate on one catalog-backed fuel rate, debit fuel/utilities inventory and cash on each `dry_batch`, echo posted gallons/cents, and derive the charge from the catalog instead of caller `rateCentsPerBu`.

## F-06 — Medium-High — no moisture/aeration observation or alerts

- **Evidence:** `FieldObservation` (`src/farmbench/engine/observe.ts:173-190`) has soil water/temp/trafficability/GDD/stage and optional management fields, but no grain moisture, EMC, RH, airflow or aeration state. The alert assembly (`observe.ts:936-969`) lists ~30 sources, none drying/moisture/mycotoxin. `get_inventory` (`src/farmbench/tools/registry/observe.ts:330-357`) is the only surface exposing raw `lot.moisturePct`. The sensor-narrowing branch of `get_weather_forecast` rebuilds `confidence` without `relativeHumidityPct` (`observe.ts:476-483`).
- **Fix:** extend `FieldObservation` and `buildObservation` with lot moisture, EMC, ambient RH, `aerationRecommended`, `wetHoldingHours` and `dryingWindowOpen`; add a `dryingAlerts()` source with `enablingTool:'manage_storage'` and exact aeration arguments; restore RH to the narrowed forecast confidence object. [[lat.md/tools#Observations]]

## F-07 — Medium — mycotoxin dockage real but partial; aeration does not reprice

- **Evidence:** `mycotoxinRiskIndex` (`drying.ts:411-431`) is called at `markets.ts:428-432` and `logistics.ts:711-715` with a literal grain temperature of 20; risk ≥ 50 forces `'sample'` → 15 % discount (`market-sale-paths.ts:36`). `aerateGrainLot` writes new moisture/grade but not `valueCents` (`drying.ts:648-659`), whereas `dryGrainLot` re-prices (`:240-248`). `settledLotPriceCents` prefers `lot.valueCents` (`markets.ts:440-449`).
- **Fix:** add `grainTemperatureC` to the lot seam from nightly weather, pass it at both sale gates, replace the cliff with an interpolated catalog discount, and reprice in `aerateGrainLot`. [[lat.md/events-markets#Markets and prices]]

## F-08 — Medium — EMC/relaxation provisional, caller-controlled, no persisted aeration state

- **Evidence:** the EMC formula (`drying.ts:383-385`) is explicitly provisional; `aerateGrainLot` allows up to 168 airflow hours and rate 1.0 (`:606-610`) while the tool defaults 24 h × 0.1 (`storage.ts:646-647`), giving ~91 % convergence in one call. No `lastAeratedDay`/`equilibriumTarget` exists on the lot. `autoGrainDrying` (`automation-effects.ts:365-442`) moves moisture 0.5 pt/night to a fixed 15 % and does not regrade.
- **Fix:** use calibrated isotherms (`CALIBRATED_DRYDOWN`, `soybeanEmcMoisturePct` in `src/farmbench/engine/calibrated-weather.ts`), bound airflow per day, persist aeration metadata, and share one EMC/grade path between manual and automated drying.

## F-09 — Critical — no profit and no aeration driver

- **Evidence:** `docs/reference/scripted-year-baseline.json`: seeds 1/2/3 profitCents −5,634,594 / −5,100,325 / −4,928,778, all `profitable:false`, one harvested lot. `scripted.ts:563-577` dries but never aerates; no aeration driver in `lifecycle-drivers.ts#LIFECYCLE_DRIVERS` or scenario in `scenario-library.ts#SCENARIOS`; no profitability floor in `scripts/check-reference-year.ts` ([[lat.md/validity-evidence#Baselines]]).
- **Fix:** after F-01–F-08, add an `aeration_response` driver with a published `DRIVER_BANDS` band and a fixed-seed counterfactual showing higher `profitCents` for weather-aware aeration; rebalance economics and enforce a profitability floor in the V-gates ([[lat.md/validity#Publication gates]]).

## F-10 — Info (verified working, no fix required)

- `relativeHumidityForDay` genuinely weather-derived and seeded (`weather.ts:157-188`); `DailyWeather.relativeHumidityPct` stored at `:142` and forecast at `:310-311`.
- `dry_batch` real mutation, capacity limit, cash ledger and `CAPACITY_EXCEEDED` reconciliation (`storage.ts:425-639`); `dryGrainLot` shrink/grade/reprice (`drying.ts:220-254`).
- `aerateGrainLot` real moisture/grade mutation and fan-cost ledger (`drying.ts:586-677`).
- Mycotoxin grade dockage reaches sale (`markets.ts:425-436`, `logistics.ts:711-717`); `GRADE_DISCOUNTS.sample = 0.15` (`market-sale-paths.ts:36`).
- `autoGrainDrying` night moisture mutation + energy ledger behind a serviced asset (`automation-effects.ts:365-442`).
- 1460-tick clock (`clock.ts#PHASE_WINDOWS`, `calendar.ts#TICKS_PER_CROP_YEAR`) and dual-basis scoring (`scoring.ts#scoreFarmRun`).

## Recommended fix order

1. **F-01, F-02** — make aeration read daily weather and expose its four controls in the advertised schema; without these the persona cannot execute its edge at all.
2. **F-04, F-03** — unify the humidity helpers and wire (or remove) the dead harvest-drydown and heat-damage code so dockage can reflect over-drying.
3. **F-06** — surface moisture, EMC, RH and aeration opportunities through observation/alerts so an agent can perceive and trigger the loop.
4. **F-05, F-07, F-08** — make fuel real, settle moisture repricing/grade consistently, and calibrate/bound the EMC mechanics.
5. **F-09** — rebalance economics, enforce a profitability floor, and publish an aeration-response driver/counterfactual; re-verify with a seed-1 dispatcher probe once runtime is available.
