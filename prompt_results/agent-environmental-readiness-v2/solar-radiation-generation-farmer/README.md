# Solar-radiation generation farmer — agentic readiness audit (v2, original re-analysis)

## Verdict

**Partially ready.** The field-to-energy enterprise is real: `convert_field_to_energy` mutates state and books capital, `settle_energy_contracts` posts real cash from a *metered* calculation that multiplies seasonal solar MJ by installed kW and structure condition, and both tools are registered, phase-gated and backed by fallback schemas. Live `dailyWeather.solarMj` now varies by day **and by seed** and is anchored to `AMES_ANCHOR`. **Core remaining gap: settlement reads a weather seed that is never published by the runner, so settled revenue is invariant to the run's actual radiation** — a probe of seeds 1/2/3 returned identical revenue of 121,776 cents despite live season totals of 5,548.6 / 5,614.7 / 5,558.1 MJ. No fixed-seed scenario or counterfactual exercises solar, so a "high-radiation year" cannot be rewarded nor a "low-radiation year" punished.

Method: grounded in root `README.md` plus non-test `lat.md/` docs, then traced current source (symbols, callers, dispatcher/registry, schemas, observation, scoring) and three read-only in-memory probes. No live model provider was invoked. Nothing was modified outside this folder.

## Lens

Sunlight-driven energy only: does daily solar radiation and its forecast ever change **settled** electricity revenue and NAV over a 365-day season, or is field-to-energy a flat contract behind an advisory reading? Out of scope: crop yield depth, livestock, grain marketing, home life/succession.

## Key design docs

- `lat.md/weather.md` — Daily weather / Forecasts / Field weather / Climate regimes.
- `lat.md/enterprise-economics.md` — Diversified enterprises (energy conversion/settlement).
- `lat.md/events-markets.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`.
- `lat.md/architecture.md`, `lat.md/simulation.md`, `lat.md/state-model.md`, `lat.md/tools.md`, `lat.md/scoring.md`, `lat.md/agent-readiness.md` (environmental-effect prompts).

## Key source symbols

- `src/farmbench/engine/weather.ts#dailyWeather` (`:319`, solar at `:359-364`), `#forecastWeatherWithConfidence` (`:553`), `#clearSkySolarMj` (`:310`).
- `src/farmbench/engine/calibrated-weather.ts#AMES_ANCHOR` (`:17`).
- `src/farmbench/engine/diversified-enterprises.ts#ENERGY_ECONOMICS` (`:74`), `#ENERGY_METER_PROFILES` (`:85`), `#energyKwhForDay` (`:100`), `#energyWeatherSeedForState` (`:122`), `#convertFieldToEnergy` (`:510`), `#energySeasonSolarMjTotal` (`:666`), `#settleEnergyContracts` (`:688`), `#energyPaybackYears` (`:325`).
- `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries` (`:38`; settlement tool `:117-166`).
- `src/farmbench/engine/observe.ts#buildObservation` (weather `solarMj` `:904-931`, `diversified` `:898-903`, assembly `:1313-1325`).
- `src/farmbench/engine/profit-opportunities.ts` (`:187-191`, `:321-325`).
- `src/farmbench/tools/input-schema-fallbacks.json` (keys `tools.convert_field_to_energy`, `tools.settle_energy_contracts`).

## Stage documents

1. [Orientation](stage-1-orientation.md)
2. [Radiation signal](stage-2-radiation-signal.md)
3. [Calibration](stage-3-calibration.md)
4. [Conversion](stage-4-conversion.md)
5. [Settlement](stage-5-settlement.md)
6. [Payback](stage-6-payback.md)
7. [Profit](stage-7-profit.md)

## What works

- `convert_field_to_energy` posts capital, creates a NAV-bearing structure, stamps `energyUse` to stop cropping, and stores `capacityKw`/`performanceRatio` (`diversified-enterprises.ts:510-659`).
- `settle_energy_contracts` computes kWh from seasonal solar, derates by structure condition, applies a 40% contracted floor, posts cash/other_income, credits the power-export meter, and stamps `lastSettledSolarMjTotal`/`lastSettledKwhGenerated` (`diversified-enterprises.ts:688-824`).
- `AMES_ANCHOR.solarMjPerM2PerDay` is consumed by the live generator at `weather.ts:314`; `solarMj` now also depends on seed via a cloud draw (`:355-364`) and on regime through precipitation.
- `buildObservation` publishes `weather.solarMj`, `weather.solarAnchorGapMj`, `diversified.energySites`; `get_enterprise_status` publishes economics/payback/NAV delta and energy sites.

## What is broken / missing

- **Critical:** `runConfig.weatherSeed` is never assigned anywhere in `src/`; `energyWeatherSeedForState` (`:122-129`) therefore always falls back to a hash of `{regime, fields}`, so settlement weather is decoupled from the run's realized radiation (probe: identical 121,776 cents on seeds 1/2/3).
- **High:** no fixed-seed scenario or counterfactual exercises solar conversion/settlement (`scripted.ts:1177-1197` only builds a digester; `lifecycle-drivers-environmental.ts:6-12` has no solar lens).
- **Medium:** `energyPaybackYears` / `energyNavDeltaCentsPerAcre` remain static constants that ignore metered revenue and condition; the fallback schema for `convert_field_to_energy` omits `acres` so staged conversion is not expressible by a native tool caller.
- **Low:** the `sell_power_export` opportunity names `settle_energy_contracts` as its tool (`profit-opportunities.ts:321-325`).

Full ranked findings, resolved-since-prior-audit notes and fix order: [findings-and-fixes.md](findings-and-fixes.md).
