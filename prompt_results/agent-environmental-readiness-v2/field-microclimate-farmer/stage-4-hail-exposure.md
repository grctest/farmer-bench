# Stage 4 — Hail exposure: does the hail multiplier change damage from the same swath?

Purpose: verify per-field hail risk is applied. **Verdict: working.**

## Design intent

`lat.md/weather.md#Field weather`:19-24; `lat.md/spatial-realism.md#Grid truth`:15.

## Source verification

- `weather.ts:1318` `hailDamageForField` prices a swath for a field; the profile's `hailRiskMultiplier` is applied through `fieldWeatherProfileForField`/`microclimateForIdentity` (`weather.ts:630,641,650,659,668,677,687`) `[source-verified]`.
- `hailSwathIntensity` is resolved per field location (`weather.ts:19-24` docs) `[source-verified]`.

## What works

An identical regional hail swath produces different damage on fields with different `hailRiskMultiplier` values — the differential hail outcome is real.

## What is broken or missing for an AI agent

- **M3 (adjacent):** the grid/cell weather path does not carry `hailRiskMultiplier` into its swath factor, so cell-level simulation can miss the differentiation `[source-verified]`.

## How to fix

Add the profile to `StandardCellWeatherInput` and scale the swath factor by `hailRiskMultiplier`. See `findings-and-fixes.md` M3.

## Evidence

All statements `[source-verified]` from current source. No `[runtime-probed]` evidence.
