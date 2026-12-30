# 02 — Seeded cell delta

Drive `cellDelta` twice at the same `--seed 1` and day: are the precip/temp/hail deltas identical, and what spatial structure do they produce?

## Source contract

`src/farmbench/engine/spatial/weather-field.ts#cellDelta` (`:200`) draws every component from the `weather` stream keyed by `(seed, stream, day, chunkPhase, salt)`:

- `tempDeltaC` — `(uniform(.../t) - 0.5) * 1.0` plus `boundedProfileTempDeltaC` (`:242`).
- `precipFactor` — correlation-weighted residual (`:264`), clamped `[0.25, 1.75]` (`:279`); a wet-day branch blends stratiform/convective shares (`:266-278`).
- `hailSwath01` — linear falloff inside the seeded `SwathGeometry` band (`:280-288`).
- `driftExposure01` — a per-cell roll against `DRIFT_EXPOSURE_FACTOR * downwind` (`:309-312`).
- `cellGeometryFor` (`:90`) resolves the convective cell by `convectiveCellForDay(seed, day)` and `convectiveRainCorrelation(distanceKm)`.

`cellWeatherInputs` (`:321`) multiplies `dayPrecipMm` by `precipFactor`, adds `tempDeltaC` to `tMinC`/`tMaxC` and rounds temperature to 0.1 °C (`:340-342`).

## Probe 2 result

`probes/probe-02-seeded-cell-delta.seed1.ts` (`.out`), F-001 geometry 200×809 at 1 m, day 178 (`precip 9.1 mm` in that call, convective intensity 0.958, wind 9.9 m/s, 123°):

| Check | Result |
|---|---|
| Two `cellDelta` calls, same seed/day/phase/cell | identical (`sameSeedDayPhaseCell: true`) |
| Two `hailSwathForDay` calls, same seed/field/day/probability | identical (`deterministic: true`) |
| Different seed / different day | deltas differ (`otherSeedDiffers`, `otherDayDiffers`) |
| Warm-day sample across columns | `tempDeltaC` ±0.5 °C, `precipFactor` 1.5909–1.6063, `hailSwath01` 0→0.5585 |
| Wet-day `cellWeatherInputs` (9.1 mm total, 1/4 slice) | `precipMm` 3.6163–3.6543, `tMinC`/`tMaxC` shifted by the cell delta |

## Spatial structure (the important nuance)

- **Determinism is solid.** Same seed/day gives byte-identical deltas; the stream and cell address are canonical (`cellRngIndex`, `chunkPhase`).
- **Hail is a coherent band.** Walking every column of one row gives a contiguous 65-column run (`cols 128–192`, peak at column 160, value 0.5585; 135 columns exactly 0). Good — it is a band, not speckle.
- **Precipitation is nearly field-uniform.** `convectiveRainCorrelation` decays over 8.5 km (`calibrated-weather.ts`), while F-001 is 200 m wide; geometry correlation is ~0.999 across the field, so the wet-day `precipFactor` spans only ~1% (1.5909–1.6063) and is dominated by the small residual noise term. On a dry day (non-wet branch) the residual alone gives 0.91–1.09. Field-scale spatial rain variation is therefore marginal at the shipped 200 m field size.
- **Wind speed does not enter `driftExposure01`.** `cellDelta` takes `windU` but only tests `windU >= 0` (`:303`), which is always true for `windMs`; drift direction comes from `windDirectionDeg` and drift magnitude never scales with wind speed.

## Verdict

Deterministic and structurally coherent (band hail, smooth precip), but the per-cell precip signal is small at field scale and wind speed is unused in drift exposure. No determinism defect.

## Fixes

1. `src/farmbench/engine/spatial/weather-field.ts#cellDelta` — use `windU` in the drift magnitude (e.g. rate scaled by `min(1, windMs / 12)`), and make the downwind bias depend on the wind direction vector rather than an always-true `windU >= 0` test.
2. If field-scale rain variation is intended to be observable, key `cellGeometryFor` correlation to a field-local storm scale (or a shorter decay) when the field is ≪ 8.5 km; otherwise document that per-cell rain spread is sub-percent at typical field sizes.

