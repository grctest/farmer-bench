# Stage 2 — Setback

## What the agent needs

Drift setback distance must scale from wind speed and direction, not a fixed label number.

## What works

- `driftSetbackDistanceM` (`weather.ts:1387-1398`) returns `baseBufferM + max(0, windMs − 5) × 6`, rounded. [runtime-probed] base 30 m → 30 m at 0 m/s, 72 m at 12 m/s. [source-verified]
- Settlement (`crop-interventions.ts:265-271`) uses this computed buffer in the deposition input, so the label buffer is not the only authority. [source-verified]
- Docs: `lat.md/compliance-trade.md#Compliance and trade integrity#Documents and label constraints`, `lat.md/weather.md#Weather and climate#Field weather`. [source-verified]

## What is broken or missing

- **W-06 (Medium):** `DRIFT_MIN_WIND_MPH = 5` (`application-constraints.ts:20`) versus `max(0, windMs − 5)` (`weather.ts:1397`) and `windMs/5` (`community.ts:585`) — the label threshold (mph) and the geometry knee (m/s) share the literal 5 in different units. [source-verified]

## How to fix

One canonical threshold in one unit, converted at the boundary; publish the applied setback in observation.

## Renewal (current source)

Stage is fully functional: `driftSetbackDistanceM` (`weather.ts:1387-1398`) is wind-scaled and used by settlement (`crop-interventions.ts:265-271`), and `MPH_PER_MS`/`windMphFromMs` (`application-constraints.ts`) resolve the former unit mismatch. W-06 is resolved.
