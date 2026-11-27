# Stage 3 — Calibration

Question: is solar output anchored to a real climate rather than arbitrary constants?

## Design intent

`lat.md/weather.md#Daily weather` names the Ames/ISU 1991–2020 anchor (15.3 MJ/m²/day solar); `lat.md/enterprise-economics.md#Final energy settlement guards` requires the no-weather fallback to be anchor-normalized.

## What works (source-verified)

- `src/farmbench/engine/calibrated-weather.ts#AMES_ANCHOR` (`:18-31`) publishes `solarMjPerM2PerDay: 15.3`, station ids, normals period and precipitation/temperature/wet-day/et0 normals. `amesSolarAnchorGapMm` (`:44-49`) and `amesSolarAnchorGapForRun` (`weather.ts:1641-1647`) expose realized-vs-anchor gaps.
- The live generator consumes the anchor: `clearSkySolarMj` (`weather.ts:310-316`) multiplies the raw sine envelope by `AMES_ANCHOR.solarMjPerM2PerDay / CLEAR_SKY_SOLAR_MEAN_MJ` (where the mean is `8 + 24/π`, `weather.ts:301-311`).
- Settlement fallback is anchor-normalized too: `src/farmbench/engine/diversified-enterprises.ts#fallbackClearSkySolarMj` (`:719-725`) rescales the same pre-calibration curve by `AMES_ANCHOR.solarMjPerM2PerDay / CLEAR_SKY_SOLAR_MEAN_MJ`; `energySeasonSolarMjTotal` (`:732-745`) uses it only when a caller supplies no daily source.
- `src/farmbench/engine/observe-views.ts#projectWeatherView` (`:1472-1477`) publishes both `amesAnchorGapMm` and `solarAnchorGapMj`, so an agent can see whether its realized season is above/below the Ames basis.

## What is broken / missing for an AI agent

- **Runtime-probed caveat:** regime-adjusted season solar differed from raw season solar for seeds 1 and 3 (6380.2 vs 5548.6; 6391.1 vs 5558.1) because `REGIME_SOLAR_WIND` (`weather.ts:1625-1638`) applies multipliers 0.7–1.15. The anchor describes the neutral generator only; a wet regime can sit ~30% below it with no separate published regime-vs-anchor gap.
- `CLEAR_SKY_SOLAR_MEAN_MJ` is duplicated as a private constant in `weather.ts:301` and `diversified-enterprises.ts:711` with only a comment ("Sync"); a future edit to one will silently break settlement/observation parity.

## How to fix

- Publish `regimeSolarMultiplier` in the observation weather block and a regime-aware anchor gap.
- Move `CLEAR_SKY_SOLAR_MEAN_MJ` into `calibrated-weather.ts` and import from both modules.
