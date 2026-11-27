# Stage 3 — Leaf wetness

**Verdict: Functional.** Rain and humid nights accumulate leaf-wetness hours from a real continuous model, bounded 0–24, rather than a constant.

## Design intent

`lat.md/weather#Field weather` and `lat.md/precision-agronomy#Pest pressure` describe wetness-driven disease; the persona expects humidity and rain to accumulate hours.

## Traced caller chain

`cropWeatherStress` (`crop-zones.ts#cropWeatherStress:1423-1522`) → `leafWetnessHours({precipMm, tMinC, tMaxC, humidityPct})` (`pests.ts#leafWetnessHours:473-498`) → `leafWetnessHoursValue` → `diseaseInfectionPressure` (`:1500-1510`) and telemetry (`agronomy.ts:1105-1106,1471-1473`).

## What works (source-verified / runtime-probed)

- `leafWetnessHours` takes `max(rainHours, dewHours)`: `rainHours = min(24, precipMm × 2.5)`, `dewHours = min(10, max(0, 12 − tMinC) × humidity × 1.5)` (`pests.ts:493-497`); humidity is the real RH or the neutral 65 fallback.
- Drought zeroes rain input (`crop-zones.ts:1477`), so a dry spell shortens wetness.
- `[runtime-probed]` Seed `"1"` leaf wetness max 24 h, mean 8.2 h, so the 10–16 h disease thresholds in `PEST_PROFILES` are crossed on wet days.

## What is broken / missing for an AI agent (source-verified)

- The "hours" are a same-day synthetic estimate from one day's rain/temperature, not an integrated multi-day canopy-wetness duration; a 2-day drizzle is treated as two independent days.
- `leafWetnessHoursValue` is computed even when no crop stand exists (returns 0, `crop-zones.ts:1473-1475`), which is correct but means a bare field shows 0 rather than "not applicable".
- No per-crop threshold in the same observation (Stage 1 gap), so the agent cannot tell whether 8 h matters for its crop.

## How to fix

Publish the crop's `leafWetnessThresholdHours` and a `wetnessHoursAdequate` boolean; consider integrating consecutive wet days in `leafWetnessHours` with a bounded carry-over, keyed by a named band test.
