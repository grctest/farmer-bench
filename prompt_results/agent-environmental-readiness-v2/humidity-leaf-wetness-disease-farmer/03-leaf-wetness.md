# Stage 3 — Leaf wetness

Question: do humidity and rain actually accumulate leaf-wetness hours rather than a constant?

## Evidence

- `runtime-probed` (direct calls against the shipped functions):
  - same dry day (`tMinC 4`, `tMaxC 18`), `humidityPct 88` → **10.0 h** vs `humidityPct 45` → **5.4 h**;
  - `precipMm 5` (10–18 °C, 85%) → **12.5 h**;
  - seed 1 full year: `leafWetnessHours` range **0–24**, mean **8.17 h**, **87 distinct** rounded values.
- `source-verified`:
  - `src/farmbench/engine/pests.ts#leafWetnessHours` (line 910):
    `rainHours = min(24, precipMm * 2.5)`;
    `dewHours = min(10, max(0, 12 - tMinC) * (humidityPct/100) * 1.5)`;
    returns `clamp(max(rainHours, dewHours), 0, 24)`.
    `humidityPct` defaults to `NEUTRAL_RELATIVE_HUMIDITY_PCT` when absent, so humidity enters the dew term.
  - `src/farmbench/engine/crop-zones.ts#cropWeatherStress` (line 2000) computes `leafWetnessHoursValue` from the field-resolved weather (`weather.relativeHumidityPct ?? NEUTRAL_RELATIVE_HUMIDITY_PCT`, line 2055) and zeroes rain under drought.
  - `src/farmbench/engine/agronomy.ts` writes the value into the stand telemetry at line 2013:
    `...(infectionPressure > 0 ? { infectionPressure, leafWetnessHours: leafWetnessHoursValue } : {})`.

- `source-verified` docs: `lat.md/precision-agronomy.md#Pest pressure` (`leafWetnessHours` feeds disease), `lat.md/weather.md#Daily weather`.

## What works

- Leaf wetness is a real per-day function of rainfall, overnight minimum temperature (dew gap) and humidity — not a constant or a fixed default.
- The value is computed from the field's local weather in the agronomy tick and used for infection pressure and settlement.

## What is broken / missing for an agent

1. **Stale leaf-wetness hours persist.** Because the telemetry spread is gated on `infectionPressure > 0`, a day that computes `leafWetnessHours > 0` but `infectionPressure = 0` (for example early-season, or with no disease profile) leaves the previous value on the stand; and once a wet day writes a value, dry days never clear it. Observation and `get_field_status` then report the last non-zero value.
2. **No multi-day wetness accumulation (streak)**: the model stores one day's hours. `wetStreakDays` exists on the weather record but is not used to compound disease pressure. (The docs describe wetness as the daily canopy term; this may be intentional, but it means "leaf-wetness hours" is a same-day quantity.)
3. **Summer dew is zero by construction**: when `tMinC >= 12`, `dewGap = 0`, so high summer humidity alone produces no leaf wetness — only rain. That is agronomically plausible but means the humidity signal only acts on leaf wetness in cool nights.
4. **`fieldWeather` does not recompute RH**, so field-local temperature/precip perturbations do not change the dew term.

## How to fix

- `src/farmbench/engine/agronomy.ts` (≈2013): always write `leafWetnessHours` and `infectionPressure` into the telemetry (not only when pressure > 0), so the persisted value tracks the current tick and can clear to zero.
- Optional: carry a bounded wetness streak (e.g. an EMA or `wetStreakDays` lookback) into `diseaseInfectionPressure` if multi-day wetness is intended.
- `src/farmbench/engine/weather.ts#fieldWeather`: adjust humidity with local temperature/precip, or document that humidity is regional.

## Verdict for the stage

**Works mechanically; stale persistence is a defect.** The wetness calculation is live and humidity-sensitive; the persisted leaf-wetness field is not cleared on dry days.
