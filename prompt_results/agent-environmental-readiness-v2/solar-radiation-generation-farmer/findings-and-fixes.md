# Findings and fixes — solar-radiation generation farmer

Severity order: Critical / High / Medium / Low. All findings are source-verified unless labelled runtime-probed.

## F-01 — High — Profit lens is a 1-day power/NAV proxy that never settles solar

**Evidence:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#powerLens` (`:522-559`) is used for id `solar-radiation-generation-farmer` (`:919-925`). It patches `extendedSystems.power.availabilityFactor` and a synthetic electricity lot; `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` (`:449-456`) is the only consumer of `availabilityFactor`. `src/farmbench/runner/scenario-library.ts#runLensCounterfactual` (`:788`) has `days = 1` and `runAllLensCounterfactuals` (`:830-838`) omits it.
**Why it blocks:** no fixed-seed 365-day evidence that radiation changes settled revenue.
**Fix:** add a `solar_year` driver that converts and settles on seeds 1/2/3 for 365 days; compare realized settlement cash; replace this proxy spec.

## F-02 — Medium — Advertised payback/NAV delta ignore metered output and condition

**Evidence:** `energyPaybackYears` (`diversified-enterprises.ts:374-377`) and `energyNavDeltaCentsPerAcre` (`:379-395`) are pure `ENERGY_ECONOMICS` constants. Settlement provenance (`lastSettledKwhGenerated`, `:870`; `lastSettledConditionFactor`, `:871`) is never read by them, though `get_enterprise_status` publishes the static values (`tools/registry/diversification.ts:517-523`).
**Fix:** add `realizedEnergyPaybackYears` / condition-aware NAV delta and publish both in `get_enterprise_status`.

## F-03 — Medium — Settlement integrates a whole year whenever called mid-season

**Evidence:** `ENERGY_SETTLEMENT_DAYS = 365` (`diversified-enterprises.ts:277`); the tool handler (`:211-227`) sums all 365 days regardless of `clock.day`; `EnergySettlementWeather` (`:747-751`) has no `settledThroughDay`.
**Fix:** add a `settledThroughDay` field and derive the day count from `clock.day`; stamp it on the site and result data.

## F-04 — Medium — Regime-adjusted solar has no published anchor gap

**Evidence:** `REGIME_SOLAR_WIND` (`weather.ts:1625-1638`) applies 0.7–1.15 multipliers; runtime probe: seed 1 raw 5548.6 vs regime 6380.2 MJ. Observation publishes only `solarAnchorGapMj` against the neutral Ames value (`observe-views.ts:1472-1477`).
**Fix:** publish `regimeSolarMultiplier` and a regime-aware anchor gap.

## F-05 — Low — `sell_power_export` opportunity advertises the wrong tool

**Evidence:** `src/farmbench/engine/profit-opportunities.ts:351-353` sets `tool: 'settle_energy_contracts'`; the actual metered-export tools are registered in `tools/registry/diversification.ts:243+` as `sell_power_export` / `settle_power_export`.
**Fix:** set `tool: 'settle_power_export'`.

## F-06 — Low — Duplicated clear-sky mean constant

**Evidence:** `CLEAR_SKY_SOLAR_MEAN_MJ` is a private constant in both `weather.ts:301` and `diversified-enterprises.ts:711`, synchronized only by a doc comment.
**Fix:** move into `calibrated-weather.ts` and import in both.

## Resolved since the prior audit (verified against current source)

- `runConfig.weatherSeed` **is** published (`run-config.ts#publishWeatherSeed:365`; `facade.ts:184`); settlement uses it (`diversification.ts:59`). The old "seed never published / flat revenue" finding is stale.
- `fallbackClearSkySolarMj` **is** anchor-normalized (`diversified-enterprises.ts:719-725`); the old "unanchored fallback" finding is stale.
- `convert_field_to_energy` has a hand-written schema **including `acres`** (`diversification.ts:143-171`); the old fallback-schema finding is stale for this tool.
- `AMES_ANCHOR` **is** consumed by the live generator (`weather.ts:310-316`).

## Recommended fix order

1. F-01 (real 365-day radiation evidence) → 2. F-02 → 3. F-03 → 4. F-04 → 5. F-05/F-06.
