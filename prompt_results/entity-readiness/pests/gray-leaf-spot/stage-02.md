# Stage 2 — Pressure and infection model

## Scope

Verify the leaf-wetness, degree-day and disease-infection math produce a seeded, bounded pressure for gray leaf spot on corn/corn_early.

## Trace

| Function | Actual implementation | Source |
|---|---|---|
| `pestDegreeDaysForDay(base, upper, tMin, tMax)` | clamps both daily temperatures into `[base, upper]`, returns `max(0, (low + high)/2 − base)`; throws on non-finite inputs or `upper <= base` | `src/farmbench/engine/pests.ts:882-908` |
| `leafWetnessHours` | `rainHours = min(24, precip × 2.5)`; `dewHours = min(10, max(0, 12 − tMin)/100 × humidityPct × 1.5)`; returns `clamp(max(rain, dew), 0, 24)` | `src/farmbench/engine/pests.ts:910-936` |
| `diseaseInfectionPressure` | `thermal = clamp(degreeDays / degreeDayThreshold, 0, 1)`; `wetness = clamp((leafWetnessHours − 0.5×threshold) / threshold, 0, 1)`; returns `clamp(thermal × wetness × canopy × (0.6 + 0.4×inoculum), 0, 1)`, default threshold 12 | `src/farmbench/engine/pests.ts:1002-1037` |
| Live call | `cropWeatherStress` computes `leafWetnessHours` from the field's local weather, selects the disease profile via `profileForCropState` and calls `diseaseInfectionPressure` with `stand.gddAccrued`, `CANOPY_SUSCEPTIBILITY_BY_STAGE[stage]` and same-crop history inoculum; then multiplies by `0.3` when a fungicide completed in the last 21 days | `src/farmbench/engine/crop-zones.ts:2000-2108` |
| Persisted state | telemetry patches `cropStand.infectionPressure` and `leafWetnessHours` only when `infectionPressure > 0`; Night stamps `settledPestProfileId` | `src/farmbench/engine/agronomy.ts:2013-2015, 2105-2113` |
| Seeded | temperature/precip/humidity come from the seeded daily/field weather; inoculum from persisted `fieldHistory`; no RNG inside the pressure formula itself | `crop-zones.ts:2055-2096`; `weather.ts` |
| Bounded | all factors clamped; `CANOPY_SUSCEPTIBILITY_BY_STAGE` in 0..1 | `crop-zones.ts:2038-2047` |

## Source-derived arithmetic

For corn: `thermal` reaches 1 at 480 GDD (corn accumulates ~1,400 GDD to maturity), canopy 1.0 at flowering / 0.9 at grain_fill, inoculum `min(1, priorCornYears/3)`. A wet day (e.g. 8 mm rain → 20 h wetness) gives `wetness = (20−6)/12 = 1` and with one prior corn year `(0.6+0.4×0.333)=0.733`, so pressure can reach ~0.73 in flowering on a wet day. A dry day only contributes dew; below 6 h wetness the term is exactly 0, so the infection pressure is a same-day weather reading (see GLS-07).

`pestDegreeDayPressure` and `pestDailyGrowth` remain advisory-only (stage-03); the 480-DD threshold therefore scales pressure rather than gating infection (the documented V-03 caveat).

## Evidence matrix

| Gate | Verdict | Evidence |
|---|---|---|
| Seeded | pass | seeded field weather + persisted history; deterministic replay |
| Bounded | pass | clamps in every helper and in `cropWeatherStress` |
| Uses 10/30 band and 480 DD | pass | profile fields read by `pestDegreeDayShare` |
| Uses 12 h leaf-wetness threshold | pass | `leafWetnessThresholdHours` consumed by `diseaseInfectionPressure` |
| Persisted on the stand | pass (whole field) / fail (zones) | `agronomy.ts:2013`; zone telemetry never writes it (GLS-02) |
| Multi-day accumulation | fail | one-day value only; zero is omitted so the last wet-day value sticks (GLS-07) |

## Status

- Evidence class: `source-verified` only; runtime not probed.
- Outcome: **Partially functional** — the formulas exist, are seeded and bounded, and are consumed live on the whole-field path, but there is no accumulation memory and the persisted value can be stale.
