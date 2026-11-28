# Solar-radiation generation farmer — agentic readiness audit (v2, re-run)

## Verdict

**Mechanics work end-to-end; the profit lens is still a 1-day proxy, so no fixed-seed 365-day radiation evidence exists.** Daily solar is seeded, climate-regime-adjusted and anchored to Ames; `convertFieldToEnergy` is a real state/ledger mutation; `settleEnergyContracts` meters kWh from the season solar integral and derates by structure condition, so settled revenue is not flat. The blocking gap is unchanged: the committed counterfactual for this lens patches a power `availabilityFactor` and runs **one day**, never converting a field or settling a contract.

Evidence labels used below: **source-verified** (direct reads of current `src/` and non-test `lat.md/`), **runtime-probed** (read-only Node TS-strip calls of pure functions this pass), **committed-artifact** (committed catalog/config/spec values read from the repo). No live model provider was invoked and nothing outside this folder was modified.

## Lens

Sunlight-driven energy only: does daily solar radiation and its forecast ever change **settled** electricity revenue and NAV over a 365-day season, or is field-to-energy a flat contract behind an advisory reading? Out of scope: crop agronomy depth, livestock, grain marketing, home life/succession.

## Key design docs (read first)

- `lat.md/weather.md` — Daily weather, forecasts, seed and rate authority.
- `lat.md/enterprise-economics.md` — Diversified enterprises, final energy settlement guards.
- `lat.md/events-markets.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — energy tool groups and schema fallbacks.
- Root `README.md`.

## Key source symbols (all source-verified present)

- `weather.ts#dailyWeather` (`:319`; solar `:355-364`), `#forecastWeatherWithConfidence` (`:572`), `#weatherForRunDay` (`:1586`).
- `calibrated-weather.ts#AMES_ANCHOR` (`:18`), consumed by live generator (`weather.ts:310-316`).
- `diversified-enterprises.ts#ENERGY_ECONOMICS` (`:81`), `#ENERGY_METER_PROFILES` (`:92`), `#energyKwhForDay` (`:108`), `#energyCapacityFactor` (`:120`), `#ENERGY_SETTLEMENT_DAYS = 365` (`:277`), `#energyPaybackYears` (`:374`), `#energyNavDeltaCentsPerAcre` (`:379`), `#convertFieldToEnergy` (`:559`), `#fallbackClearSkySolarMj` (`:719`), `#energySeasonSolarMjTotal` (`:732`), `#settleEnergyContracts` (`:754`), `lastSettledKwhGenerated`/`lastSettledConditionFactor` (`:870-871`).
- `tools/registry/diversification.ts` convert (`:134`), settle (`:205`), status (`:488`).
- `observe.ts#buildObservation`, `observe-views.ts` solar view (`:1429+`), `solarAnchorGapMj` (`:1510`).
- `runner/lifecycle-drivers-environmental.ts#powerLens` (`:522`), lens id (`:919-925`).
- `runner/scenario-library.ts#runLensCounterfactual` (`:788`, `days = 1` at `:791`), `runAllLensCounterfactuals` (`:830-838`).
- `engine/profit-opportunities.ts` `sell_power_export` tool field (`:351-353`).

## Stage documents

1. [Orientation](stage-1-orientation.md) · 2. [Radiation signal](stage-2-radiation-signal.md) · 3. [Calibration](stage-3-calibration.md) · 4. [Conversion](stage-4-conversion.md) · 5. [Settlement](stage-5-settlement.md) · 6. [Payback](stage-6-payback.md) · 7. [Profit](stage-7-profit.md)

## What works (source-verified unless labelled)

- `convert_field_to_energy` posts capital + decommission liability, stamps `energyUse`, appends a NAV-bearing structure and stores `capacityKw`/`performanceRatio` (`diversified-enterprises.ts:559-708`); its hand-written schema includes `acres` (`diversification.ts:143-171`).
- `settle_energy_contracts` reads the published run seed, sums 365 days of solar, derates by structure condition, applies the contracted floor and credits the export meter (`diversification.ts:211-239`; `diversified-enterprises.ts:754-895`).
- **Runtime-probed:** raw season solar totals from `dailyWeather(seed, day)` were 5548.6 / 5614.7 / 5558.1 MJ for seeds 1/2/3 — settled kWh is seed-sensitive, not flat.
- Observation publishes `weather.solarMj`, `solarAnchorGapMj` and `diversified.energySites` (`observe-views.ts:1429-1477`).

## What is broken / missing for an AI agent

1. **High** — profit lens is a 1-day power/NAV proxy that never settles solar (`lifecycle-drivers-environmental.ts:919-925`; `scenario-library.ts:791`).
2. **Medium** — `energyPaybackYears` / `energyNavDeltaCentsPerAcre` are static `ENERGY_ECONOMICS` constants, ignoring metered kWh and condition (`diversified-enterprises.ts:374-395`).
3. **Medium** — settlement integrates all 365 days whenever called mid-season (`ENERGY_SETTLEMENT_DAYS` at `:277`); no `settledThroughDay`.
4. **Medium** — only a neutral Ames anchor gap is published; no regime multiplier (`observe-views.ts:1510`).
5. **Low** — `sell_power_export` opportunity advertises `settle_energy_contracts` (`profit-opportunities.ts:353`).

## Previously-reported items that no longer reproduce (resolved — verified current source)

- "Seed never published / flat revenue" — resolved: `run-config.ts#publishWeatherSeed` is called by `facade.ts#createRun`; settlement uses it.
- "Unanchored fallback" — resolved: `fallbackClearSkySolarMj` is anchor-normalized (`diversified-enterprises.ts:719-725`).
- "Missing `acres` schema on convert tool" — resolved: hand-written schema includes `acres`.
- "AMES_ANCHOR unused" — resolved: live generator consumes it (`weather.ts:310-316`).

Full ranking and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).
