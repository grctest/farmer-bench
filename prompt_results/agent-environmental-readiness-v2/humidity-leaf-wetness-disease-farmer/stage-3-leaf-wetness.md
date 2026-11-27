# Stage 3 — Leaf wetness

See [README.md](README.md). This stage asks whether humidity and rain accumulate leaf-wetness hours rather than a constant.

## What works

- `pests.ts#leafWetnessHours` (`:229-254`) computes `rainHours = min(24, precipMm × 2.5)` and `dewHours = min(10, max(0, 12 - tMinC) × humidity × 1.5)`, returning the max. Both rain and real humidity contribute.
- The live caller is now `src/farmbench/engine/crop-zones.ts#cropWeatherStress` (`:1316-1325`), which passes `precipMm`, `tMinC`, `tMaxC` and **`humidityPct: weather.relativeHumidityPct ?? NEUTRAL_RELATIVE_HUMIDITY_PCT`** — the previously missing humidity argument is fixed. [[lat.md/precision-agronomy#Pest pressure]]
- Seed-1 probe at tMin = 5 °C: wetness `4.72 h @ RH 45`, `6.82 @ 65`, `8.93 @ 85`, `10.0 @ 98`; an 8 mm rain day gives 20 h. So humidity genuinely accumulates wetness hours.
- The result is persisted on the stand as telemetry (`agronomy.ts:1177-1179` → `withStandTelemetry`) and exposed in `get_field_status`.

## What is broken / missing for an agent

1. The dew term only activates when `tMinC < 12` (`pests.ts:251`); warm humid nights produce zero dew wetness, so the signal is seasonally gated. This is physically reasonable but means midsummer humid spells only matter via rain.
2. Wetness is recomputed per tick from same-day weather rather than accumulated across consecutive wet days; there is no multi-day canopy-duration memory in `cropWeatherStress`.

## How to fix

- If agronomic fidelity is desired, add a bounded trailing wetness accumulator on the field seam (neutral default 0) so consecutive humid nights raise infection pressure; otherwise document that wetness is a same-day estimate.
- Add a seeded assertion that two fields with identical rain but different field-local humidity produce different `leafWetnessHours`.
