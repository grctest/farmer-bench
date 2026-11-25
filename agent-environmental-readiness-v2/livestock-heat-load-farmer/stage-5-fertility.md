# Stage 5 — Fertility

**Verdict: Fully ready.** Ambient tMax now reaches every conception path; the prior audit’s dead heat-fertility path is fixed.

## What works

- `src/farmbench/engine/livestock-ration.ts#heatFertilityFactor` (`livestock-ration.ts:716-720`) returns 1.0 ≤27 °C, 0.5 at ≥38 °C, and is applied in `#conceptionProbability` only when `tMaxC` is supplied (`livestock-ration.ts:415-445`).
- AI on-farm: `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#breedLivestock` resolves `weatherForRunDay({seed, climate, yearIndex, day}).tMaxC` (`registry-livestock-husbandry.ts:377-382`) and passes it to `conceptionProbability` (`:386-391`); the result fields include `tMaxC` and `conceptionProbability` in `CONCEPTION_FAILED` data (`:452-467`).
- Natural service now also rolls against `heatFertilityFactor(tMaxC)` (`registry-livestock-husbandry.ts:470-497`).
- Night timed-AI: `src/farmbench/engine/advanced-reproduction.ts#advanceReproductionNight` derives AI-day weather with `weatherForRunDay` and passes `tMaxC` into `conceptionProbability` (`advanced-reproduction.ts:210-220`); the pass is live in the Night domain loop (`lat.md/livestock-systems#Advanced reproduction`).
- On hot days the curve is reachable: 7 days ≥35 °C and 3 days ≥38 °C on seed 1, so `heatFertilityFactor` differs from 1 in a real year.

## What is broken / missing for an agent

- No structured “heat will suppress conception” warning precedes a breeding decision; the agent must read `weather.tMaxC` and know the curve. The breed response reports the factor only *after* a failed service.
- `heatFertilityFactor` has no published calibration band, so the expected calf loss from a hot spell is not priceable in advance.

## How to fix

- Add a breeding alert when forecast tMax >27 °C that names `manage_livestock action=breed` with a heat note, and publish the fertility curve in the calibration register.

## Citations

`lat.md/livestock-systems#Advanced reproduction` and `#Nutrition and growth`; `src/farmbench/engine/livestock-ration.ts:415-445,711-720`; `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:377-391,452-497`; `src/farmbench/engine/advanced-reproduction.ts:196-234`; `src/farmbench/engine/weather.ts:1465-1502`.
