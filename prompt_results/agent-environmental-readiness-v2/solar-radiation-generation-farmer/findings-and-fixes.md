# Findings and fixes — solar-radiation generation farmer (re-run)

Severity order: Critical / High / Medium / Low. Every finding below was re-verified against current source this pass; none were silently inherited. Evidence labels: **source-verified**, **runtime-probed**, **committed-artifact**.

## F-01 — High — Profit lens is a 1-day power/NAV proxy that never settles solar

**Evidence (source-verified):** `runner/lifecycle-drivers-environmental.ts#powerLens` (`:522-559`) backs id `solar-radiation-generation-farmer` (`:919-925`). It patches `extendedSystems.power.availabilityFactor` and a synthetic electricity lot; the only consumer is `scoring.ts#environmentalQualityBreakdown`. `runner/scenario-library.ts#runLensCounterfactual` (`:788`) defaults `days = 1` (`:791`); `runAllLensCounterfactuals` (`:830-838`) does not override it. **(committed-artifact):** the spec table entry is committed in `lifecycle-drivers-environmental.ts:919-925`.
**Why it blocks:** no fixed-seed 365-day evidence that radiation changes settled revenue.
**Fix:** add a `solar_year` driver that calls `convert_field_to_energy` and `settle_energy_contracts` on seeds 1/2/3 over 365 days and compares realized settlement cash; replace this proxy spec.

## F-02 — Medium — Advertised payback/NAV delta ignore metered output and condition

**Evidence (source-verified):** `energyPaybackYears` (`:374-377`) and `energyNavDeltaCentsPerAcre` (`:379-395`) are pure `ENERGY_ECONOMICS` constants. Settlement provenance `lastSettledKwhGenerated` / `lastSettledConditionFactor` (`:870-871`) is never read by them, though status publishes the static values (`tools/registry/diversification.ts:517-523`).
**Fix:** add `realizedEnergyPaybackYears` and a condition-aware NAV delta; publish both in `get_enterprise_status`.

## F-03 — Medium — Settlement integrates a whole year whenever called mid-season

**Evidence (source-verified):** `ENERGY_SETTLEMENT_DAYS = 365` (`:277`); `settleEnergyContracts` (`:754-800`) uses `energySeasonSolarMjTotal(ENERGY_SETTLEMENT_DAYS)` regardless of `clock.day`; `EnergySettlementWeather` has no `settledThroughDay`.
**Fix:** add a `settledThroughDay` field, derive the day count from `clock.day`, and stamp it on the site and result data.

## F-04 — Medium — Regime-adjusted solar has no published anchor gap

**Evidence (source-verified):** `REGIME_SOLAR_WIND` (`weather.ts:1625-1638`) applies regime multipliers to solar. **Runtime-probed:** raw season solar 5548.6 vs regime-adjusted higher for seed 1. Observation publishes only `solarAnchorGapMj` against the neutral Ames value (`observe-views.ts:1510`).
**Fix:** publish `regimeSolarMultiplier` and a regime-aware anchor gap in the weather view.

## F-05 — Low — `sell_power_export` opportunity advertises the wrong tool

**Evidence (source-verified):** `engine/profit-opportunities.ts:351-353` sets `tool: 'settle_energy_contracts'`; the metered export tools are registered in `diversification.ts:243+` as `sell_power_export` / `settle_power_export`.
**Fix:** set `tool: 'settle_power_export'`.

## F-06 — Low — Duplicated clear-sky mean constant

**Evidence (source-verified):** `CLEAR_SKY_SOLAR_MEAN_MJ` is a private constant in both `weather.ts:301` and `diversified-enterprises.ts:711`, synchronized only by a doc comment.
**Fix:** move into `calibrated-weather.ts` and import in both.

## Confirmed working (not findings)

- Seed published via `run-config.ts#publishWeatherSeed` → `facade.ts#createRun`; settlement consumes it (source-verified).
- Conversion and settlement are real ledger/state mutations with hand-written schemas incl. `acres` (source-verified).
- `fallbackClearSkySolarMj` anchor-normalized (`:719-725`); `AMES_ANCHOR` consumed by the live generator (source-verified).
- Solar varies by seed and day (**runtime-probed**: 5548.6 / 5614.7 / 5558.1 MJ).

## Resolved since the prior audit (re-verified, no longer reproduce)

- Weather seed unpublished / flat revenue; unanchored fallback; missing `acres` schema; unused `AMES_ANCHOR`. All four are fixed in current source.

## Recommended fix order

F-01 → F-02 → F-03 → F-04 → F-05/F-06.
