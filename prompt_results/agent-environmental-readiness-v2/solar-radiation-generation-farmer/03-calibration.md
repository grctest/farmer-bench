# Calibration

## Is solar tied to a real climate anchor?

Yes. `AMES_ANCHOR` in `src/farmbench/engine/calibrated-weather.ts` is the
Ames/ISU Agronomy Farm (station ids `USW00014933` / `AMW`, 42.03°N,
-93.62°W, 1991–2020 normals). Its solar value is 15.3 MJ/m²/day, alongside
959 mm annual precipitation, 9.2 °C mean temperature, 101.8 wet days and
3.2 mm/day `et0`.

The live generator does not use the anchor as a decoration:

- `clearSkySolarMj(day)` is `max(2, (8 + 12·sin(day/365·π)) ·
  (AMES_ANCHOR.solarMjPerM2PerDay / (8 + 24/π)))`. The clear-sky mean is
  therefore pinned to 15.3.
- `dailyWeather` multiplies by a seeded cloud factor, divided by
  `CLOUD_FACTOR_MEAN = 0.86` to keep the annual mean near the anchor, and
  floors at 2 MJ/m². Run-day mean on seeds 1–5 was 15.20–15.38 MJ/m²
  (within ±0.6%).
- The fallback for sessions without a climate seam,
  `fallbackClearSkySolarMj(day)`, applies the same normalisation, so the
  energy settlement never prices a second irradiation basis.
- The climate regime later multiplies solar once: drought 1.15, heat 1.1,
  neutral 1.0, cool 0.85, wet 0.7 (`REGIME_SOLAR_WIND`; `applyClimateRegime`
  and `applyClimateRegimeState`). Year 0 reports a real seeded regime rather
  than a neutral placeholder; seed 1 year 0 was drought, giving 6,561.5
  MJ/m² for the year.
- The published gap readout uses the same anchor:
  `amesSolarAnchorGapForRun(seed)` and `weather.solarAnchorGapMj` (seed 1
  day 1 = -6.4 MJ/m² for the daily value).

## What works

- The anchor is traceable to a named station and normal period; the
  `lat.md/weather.md` docs record the same numbers (`source-verified`,
  `doc-derived`).
- The same anchor basis feeds both the generator and the settlement fallback
  (`source-verified`).
- `solarGddModifier` links solar radiation to crop thermal time in
  `phenology.ts#effectiveGddForDay` (bounded sensitivity ±25%, cap 0.25), so
  the solar field is used by more than the energy path. This is within scope
  only as a sanity check; crop agronomy depth was not audited.
- `AMES_ANCHOR` is exported and referenced 13 times across `src/`; the
  calibration is inspectable by an agent through
  `weather.solarAnchorGapMj`.

## Caveats

1. **The anchor is a daily mean, not a seasonal shape.** The clear-sky curve
   is a simple sine envelope with a seeded cloud factor; it does not use
   monthly solar normals. That is consistent with the documented design
   ("anchor" not a full radiation model), but it means mid-season predictions
   are shaped by the sine, not by a station climatology.
   - Source: `src/farmbench/engine/weather.ts#clearSkySolarMj`.
2. **The fallback is a sine curve, not observed weather.** It is anchored to
   15.3 MJ/m²/day but does not vary by seed. It is only used when no weather
   source is supplied; the live tool path supplies the seeded daily source, so
   this is not a live defect.
   - Source: `src/farmbench/engine/diversified-enterprises.ts#fallbackClearSkySolarMj`.
3. **Day-vs-season anchor readout naming.** `amesSolarAnchorGapMm` returns
   MJ/m² despite the `Mm` suffix (legacy name); `weather.solarAnchorGapMj` is
   the correctly labelled field. This is cosmetic but could confuse a reader
   of `calibrated-weather.ts`.
   - Source: `src/farmbench/engine/calibrated-weather.ts#amesSolarAnchorGapMm`.

## Evidence

- `source-verified`: `src/farmbench/engine/calibrated-weather.ts#AMES_ANCHOR`,
  `#amesSolarAnchorGapMm`; `src/farmbench/engine/weather.ts#clearSkySolarMj`,
  `#CLOUD_FACTOR_MEAN`, `#REGIME_SOLAR_WIND`;
  `src/farmbench/engine/diversified-enterprises.ts#fallbackClearSkySolarMj`;
  `src/farmbench/engine/phenology.ts#solarGddModifier`.
- `runtime-probed`: anchor gap from `get_observation`; raw and
  regime-adjusted season totals for seeds 1–5.
- `doc-derived`: `lat.md/weather.md` ("Daily weather", "Climate regimes",
  "Weather, physics and reachability" in `lat.md/environmental-systems.md`).
