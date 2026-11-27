# Stage 5 — Drydown (field-microclimate farmer)

**Stage question:** does drydown rate change how fast a field's grain moisture falls toward equilibrium after rain?

Verdict: **Wired override, but no field-specific rate or field-specific weather in the live estimate.**

## What works

- `estimateFieldHarvestMoisturePct` (`src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct:30-54`) implements a real trajectory: each day's drydown = `rate × temperatureFactor × vpdFactor`, with rain pausing drying and a rewetting term bounded by `FIELD_REWET_CEILING_PCT`.
- `estimateCalibratedHarvestMoisturePct` (`:239-269`) accepts `drydownRateOverridePctPerDay`, so a per-field rate can override the crop/catalog default (`:254-257`), and uses humidity-aware moisture when available.
- `crop-completion.ts#estimateHarvestMoisture:363-409` now passes `fieldMicroclimate?.drydownRatePctPerDay` as that override (`:400-402`), reading `field.microclimate` at `:822-826`. `aerationEquilibriumMoisturePct` (`drying.ts#aerationEquilibriumMoisturePct:489`) drives real bin-aeration moisture/grade changes (`drying.ts:902`, exposed at `tools/registry/observability.ts:158`).

## What is broken / missing

1. **Override is always undefined (High).** With no field profile, `drydownRateOverridePctPerDay` is never supplied, so every field uses the catalog/calibrated crop rate. Two fields of the same crop dry identically.
2. **Weather days are regional and regime-blind (High).** `estimateHarvestMoisture` builds its `weatherDays` from `dailyWeather(seed, ((maturityOrdinal+index)%365)+1)` (`crop-completion.ts:390-393`), bypassing `weatherForRunDay`/`weatherForField`. So even a field-specific rate would be driven by regional, non-regime weather, not the field's actual rain/temperature history.
3. **Aeration is a different mechanic (Medium).** `aerationEquilibriumMoisturePct` is bin storage aeration (air temp/RH), not standing-crop drydown; it cannot substitute for the field rate.

## How to fix

- Populate `drydownRatePctPerDay` per field (Stage 1) so the override is real.
- Replace `dailyWeather(...)` at `crop-completion.ts:392` with a field-resolved helper (`weatherForField({ seed, climate: state.climate, yearIndex, day, fieldId, profile })`) so drydown reflects the field's actual weather.
- Add a two-field counterfactual asserting different harvest moisture/grade for slow vs fast drydown fields after the same rain.

Cross-refs: [[lat.md/crops#Yield and harvest]], [[lat.md/weather#Daily weather]], [[lat.md/crops#Crop development]].
