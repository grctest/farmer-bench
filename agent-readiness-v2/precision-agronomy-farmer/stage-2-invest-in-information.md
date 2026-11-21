# Stage 2 — Invest in information

## Intended behavior

The agent buys hardware and services that reduce observation noise without revealing hidden truth: sensors (`SENSOR_CATALOG`), subscriptions (`SUBSCRIPTION_CATALOG`), paid specialist consultations with realistic reply latency, and physical letters that are opened/flagged/routed. `lat.md/information-programs.md#Sensors and subscriptions` states `sensorNoiseMultiplier` and `subscriptionNoiseMultiplier` reduce error and never reveal truth; `#Professional consultations` describes fees, lags, accuracy and bounded confidence-scored answers; `#Physical letters and light triage` describes seeded arrival and triage. `lat.md/tool-catalog.md#Info, compliance, and systems` maps these to `info-advice.ts`/`info-value.ts`, `consultation.ts`, `letters.ts`.

## What works now

Every listed tool was called successfully in the seed-1 probe and mutated state:

- **Sensors:** `buy_sensor({sensorId:'soil_moisture_probe', fieldId:'F-001', quantity:1})` → OK, cost 2,400¢, 1.5 owner hours, noiseMultiplier 0.62, a dated installed record with expiry (`src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries`, `src/farmbench/engine/info-sensors.ts#SENSOR_CATALOG`). `get_sensors` lists installed devices, their coverage and published multipliers, plus a catalog.
- **Subscriptions:** `subscribe({subscriptionId:'agronomy_service'})` → OK, cost 42,000¢, 0.5 owner hours, noiseMultiplier 0.65, one-year expiry, covered source `crop_consultant`, lagReductionDays 1. `get_subscriptions` lists active services and multipliers.
- **Consultations:** `manage_consultation({action:'request', specialistId:'agronomist', topic:'crop', brief:'…'})` → OK, created `CONSULT-0-1-0`, cost 15,000¢, `arrivalDay:4`. `manage_consultation({action:'status'})` later listed the request with its brief and arrival day. `src/farmbench/tools/registry/consultation.ts#consultationToolEntries`, `src/farmbench/engine/consultation.ts#SPECIALISTS`.
- **Mail:** `manage_mail({action:'receive',count:10})` → OK, produced five seeded letters with arrival days (day 1/4/5/7). `list`/`open`/`flag`/`route` are reachable. `src/farmbench/engine/letters.ts#receiveLetters`, `lat.md/information-programs.md#Physical letters and light triage`.
- **Noise actually decreases and truth is never published (FIXED since v1).** Probe (`probe-pa-noise2.ts`, same seed/day/source): baseline fidelity 1.0 / `observation.error` 59.4; with `agronomy_service` 0.65 / 57.57; with `market_terminal` (bought farm-wide, no `fieldId`) 0.7 / 26.04; with `market_news` 0.65 / 20.89. `get_advice` combines sensor and subscription multipliers at `src/farmbench/tools/registry/info-advice.ts:151-165` and strips `truth` at `:184-186`. This is the core v1 PA-1/PA-17 fidelity claim, now verified working.
- Provider-invocable argument schemas are usable (PA-11 FIXED): `fallbackArgKeysFor` merges `COMMON_TOOL_ARG_KEYS` into every generated schema (`src/farmbench/tools/input-schema-fallbacks.ts:24,145-149`), so native callers can pass `fieldId`, `sensorId`, `subscriptionId`, `specialistId`, etc.

## What is broken / missing now

1. **Mail routing is notice-only (PA-18, still open).** `routeLetter` writes `routedTo` and clears `flagged` but never dispatches the required action (`src/farmbench/engine/letters.ts:235-254`); the tool returns only the letter record. `lat.md/information-programs.md#Physical letters and light triage` still claims routing "invokes an existing tool". Probe alerts were all "Unrouted letter: …" with no enabling tool.
2. **Sensor/subscription capital has no NAV bucket (NEW-1, still open).** `NavBreakdown` in `src/farmbench/engine/scoring.ts:26-43` has no field for sensors or automation assets, so a purchased sensor is pure cash outflow in scoring even though it lowers noise. The instrument is alive mechanically but invisible as an asset.
3. **Advice-quality helpers remain dead (PA-17, partially fixed).** `adviceBiasScore` and `adviceConflictDiscount` are defined and public-exported but have no callers (`src/farmbench/engine/info-network.ts:320,328`; only re-exported in `public/engine.ts:276-277`). Bias/conflict are reported as data but never folded into the fidelity multiplier or a decision. `knowledgeFlagReduction` *is* called in `adjustedRiskRate` (`info-network.ts:486`), so that part is live.
4. **`scout_field` ignores owned sensors (PA-17, partially fixed).** The free scout applies a fixed ±12% seed noise (`src/farmbench/tools/registry/field-work.ts:440-452`) and accepts no `noiseMultiplier`; only the paid `scout_field_visit` path applies `scoutingSensorMultiplier`/`subscriptionScoutingMultiplier` (`src/farmbench/tools/registry/info-economy.ts:572-597`). A sensor bought to tighten pest reads only affects paid scouting/advice/forecast, not the free read.

## Exact fixes

- **PA-18:** in the `manage_mail` route handler, resolve `letter.requiredAction` through the dispatcher (or a pure resolver that performs the same state mutation) when routed, and return the dispatched tool result; otherwise change `lat.md/information-programs.md#Physical letters and light triage` to "records routing intent only".
- **NEW-1:** add `sensors`/`automationAssets` buckets to `src/farmbench/engine/scoring.ts#NavBreakdown` (and `computeNav`/haircut buckets), valuing installed hardware at a documented residual schedule; otherwise document that information hardware is expensed, not capitalized.
- **PA-17:** fold `adviceBiasScore`/`adviceConflictDiscount` into `fidelityMultiplier` at `src/farmbench/tools/registry/info-advice.ts:162-165`, and apply `sensorNoiseMultiplier`/scouting subscription multipliers to `scout_field` at `src/farmbench/tools/registry/field-work.ts:440-452` (accept a `noiseMultiplier` argument like `scout_field_visit`).
