# Solar-radiation generation farmer — agentic readiness audit (v2)

## Verdict

**Mostly operational end-to-end; profit evidence is proxy-only.** Solar radiation is live, seeded, climate-regime-adjusted and anchored to Ames; field-to-energy conversion is a real state/ledger mutation; settlement meters kWh from the season's solar integral and structure condition, so settled revenue is not flat. The remaining blocker is evidence, not mechanics: the committed 365-day counterfactual for this lens never converts a field or settles a contract — it patches a power `availabilityFactor` and a synthetic electricity lot and runs one day.

Method: root `README.md` + non-test `lat.md/` docs read first, then direct source reads. One read-only in-memory probe was run with Node's TS stripper (pure weather/energy functions only); no live model provider was invoked and no source was modified. Claims are labelled **source-verified** or **runtime-probed** in each stage document.

## Lens

Sunlight-driven energy only: does daily solar radiation and its forecast ever change **settled** electricity revenue and NAV over a 365-day season, or is field-to-energy a flat contract behind an advisory reading? Out of scope: crop agronomy depth, livestock, grain marketing, home life/succession.

## Key design docs

- `lat.md/weather.md` — Daily weather / Forecasts / Seed and rate authority.
- `lat.md/enterprise-economics.md` — Diversified enterprises / Final energy settlement guards.
- `lat.md/events-markets.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`.
- `lat.md/environmental-systems.md` — Environmental readiness integration.

## Key source symbols (all verified present)

- `src/farmbench/engine/weather.ts#dailyWeather` (`:319`; solar `:355-364`), `#forecastWeatherWithConfidence` (`:572`), `#weatherForRunDay` (`:1586`), `#clearSkySolarMj` (`:310`, private).
- `src/farmbench/engine/calibrated-weather.ts#AMES_ANCHOR` (`:18`, solar `15.3` at `:28`).
- `src/farmbench/engine/diversified-enterprises.ts#ENERGY_ECONOMICS` (`:81`), `#ENERGY_METER_PROFILES` (`:92`), `#energyKwhForDay` (`:108`), `#energyWeatherSeedForState` (`:130`), `#convertFieldToEnergy` (`:559`), `#fallbackClearSkySolarMj` (`:719`), `#energySeasonSolarMjTotal` (`:732`), `#settleEnergyContracts` (`:754`), `#energyPaybackYears` (`:374`).
- `src/farmbench/engine/run-config.ts#publishWeatherSeed` (`:365`), called by `src/farmbench/engine/facade.ts#createRun` (`:184`).
- `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries` (`:92`; convert `:134`, settle `:205`, status `:488`).
- `src/farmbench/engine/observe.ts#buildObservation` (`:2280`), `src/farmbench/engine/observe-views.ts#projectWeatherView` (`:1429`).
- `src/farmbench/runner/lifecycle-drivers-environmental.ts#powerLens` (`:522`), `#COUNTERFACTUAL_SPECS` entry (`:919-925`); `src/farmbench/runner/scenario-library.ts#runLensCounterfactual` (`:788`, `days = 1`).

## Stage documents

1. [Orientation](stage-1-orientation.md)
2. [Radiation signal](stage-2-radiation-signal.md)
3. [Calibration](stage-3-calibration.md)
4. [Conversion](stage-4-conversion.md)
5. [Settlement](stage-5-settlement.md)
6. [Payback](stage-6-payback.md)
7. [Profit](stage-7-profit.md)

## What works

- `convert_field_to_energy` posts capital + decommission liability, stamps `energyUse`, appends a NAV-bearing structure and stores `capacityKw`/`performanceRatio` (`diversified-enterprises.ts:559-708`). Its hand-written schema includes `acres` (`diversification.ts:143-171`).
- `settle_energy_contracts` reads `weatherForRunDay` with the published run seed, sums 365 days of solar, derates by structure condition, applies a 40% contracted floor and credits the export meter (`diversification.ts:211-239`; `diversified-enterprises.ts:754-895`).
- Settlement is seed-sensitive: runtime probe of pure functions gave regime-adjusted season solar 6380.2 / 5614.7 / 6391.1 MJ for seeds 1/2/3, i.e. ~1.36M / 1.20M / 1.36M cents on a 10-acre solar site at 8c/kWh.
- Observation publishes `weather.solarMj`, `solarAnchorGapMj`, `diversified.energySites` via the same regime-aware weather source (`observe-views.ts:1429-1477,2359-2383`).

## What is broken / missing

- **High:** profit lens is a 1-day power/NAV proxy, not a solar season (`lifecycle-drivers-environmental.ts:919-925`; `scenario-library.ts:788-824`).
- **Medium:** `energyPaybackYears` / `energyNavDeltaCentsPerAcre` are static economics constants, ignoring metered kWh and condition (`diversified-enterprises.ts:374-395`).
- **Medium:** settlement integrates the whole 365-day year whenever the tool is called in M/A/E; no tool exposes day-index or forecast-vs-realized reconciliation for a partial season.
- **Low:** `sell_power_export` profit opportunity advertises the wrong enabling tool (`profit-opportunities.ts:351-353`).

Full ranking and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).
