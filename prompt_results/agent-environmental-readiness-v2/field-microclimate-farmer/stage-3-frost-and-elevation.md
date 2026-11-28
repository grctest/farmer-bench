# Stage 3 — Frost and elevation: do offsets change night temperature and stand risk?

Purpose: confirm frost pockets and relative elevation affect risk, including at harvest. **Verdict: stand risk is profile-aware; the harvest gate is regional-forecast-only (residual).**

## Design intent

`lat.md/weather.md#Field weather`:19-24 and `#Per-field weather and soil settlement`:25; `lat.md/crops.md#Crop development`:19.

## Source verification

- `weather.ts:770` applies `frostPocketOffsetC` to field temperature; `agronomy-field-weather.ts:104` applies the same offset to stand frost exposure `[source-verified]`.
- `frostHarvestGate` (`weather.ts:1203-1250`) accepts `forecastMinC` and optional `protectedBufferC`, not a field profile offset `[source-verified]`.
- Both harvest creation callers pass regional/paid-advice forecasts: `tools/registry-work-orders.ts:449-452`, `tools/registry-work-order-harvest.ts:442-448` (resolved M4) `[source-verified]`.

## What works

Frost pockets and elevation change a field's night temperature and stand-level risk, so a cold pocket genuinely diverges from the regional forecast.

## What is broken or missing for an AI agent

- **Residual of resolved M4:** the harvest frost gate is now wired but does not use the field's own frost-pocket offset; a protected pocket can be over-gated and an exposed pocket under-gated. The helper's doc also still says "helper only" `[source-verified]`.

## How to fix

Pass the resolved `frostPocketOffsetForProfile(field)` into `frostHarvestGate` via `protectedBufferC` (with the correct sign convention) and update the helper doc. See `findings-and-fixes.md`, resolved M4 residual.

## Evidence

All statements `[source-verified]` from current source. No `[runtime-probed]` evidence.
