# Stage 4 — Infection pressure

See [README.md](README.md). This stage asks whether wetness hours convert into disease infection pressure on the stand. **Live.**

## What works

- `crop-zones.ts#cropWeatherStress` (`:1326-1350`) selects a real disease profile from `PEST_PROFILES` by crop and susceptible stage, then calls `pests.ts#diseaseInfectionPressure` with `degreeDays: stand.gddAccrued`, `leafWetnessHours`, and `inoculum` derived from rotation history; it scales pressure by 0.3 when a recent fungicide was applied (`:1350`).
- `agronomy.ts:889-920` passes a `diseaseFactor` of `greenhouseDiseaseFactor × (1 + 0.5 × infectionPressure)` into `fieldPestQuality` (`:396-461`), which divides quality; `pestQuality` reaches `cumulativeQuality` via `advanceFieldCrop` (`:1190-1233`). [[lat.md/precision-agronomy#Pest pressure]]
- At harvest, `src/farmbench/engine/crop-completion.ts:1034-1052` applies `yield.ts#diseaseSeverityYieldFactor` using `stand.infectionPressure` and the profile's `maxYieldLossPct` for corn/corn_early/soybean, and downgrades the lot grade to `US No. 2` when `diseaseFactor < 0.92`. Potato/wheat/barley keep their own timing-adjusted blight/Fusarium paths (`:1013-1033`).
- Seed-1 probe: gray-leaf-spot pressure rises `0.000 → 0.041 → 0.146 → 0.200` as RH goes 45→98 at fixed cool-night temperature and 400 GDD.

## What is broken / missing for an agent

1. Realistic pressure tops out around 0.2 for the sample profile/DD, so `diseaseSeverityYieldFactor` with a ~0.15 max loss implies only a ~3% harvest haircut; the larger effect is the `fieldPestQuality` disease factor (≈9% at pressure 0.2). The chain is live but modest in magnitude.
2. Profiles for additional diseases (e.g. white mould) may not be selectable for all crop/stage combinations, so some crops have no disease arm even when wet.
3. `pestDegreeDayPressure`/`pestDailyGrowth` remain advisory dead helpers (`precision-agronomy.md:35` confirms), so there are multiple "pressure" definitions; only `cropWeatherStress`'s value settles.

## How to fix

- Calibrate `PEST_PROFILES.gray_leaf_spot/…degreeDayThreshold` and `maxYieldLossPct` so a wet season at realistic GDD produces a material (5–15%) yield band; publish the band.
- Make `pestEpidemiologyAdvice`/`get_spray_stop_status` use the persisted `infectionPressure` rather than `1 - quality`, and retire the dead pressure helpers.
