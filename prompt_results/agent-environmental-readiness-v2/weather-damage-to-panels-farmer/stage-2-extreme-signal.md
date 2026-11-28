# Stage 2 — Extreme signal

Question: can hail, derecho and blizzard actually occur with real intensity?

## Design intent

`lat.md/weather.md#Climate regimes` describes calibrated extremes with published annual probabilities and enabled packs.

## What works (source-verified)

- `calibrated-weather.ts#CALIBRATED_EXTREMES` (`:283-357`) catalogs hail, derecho, blizzard with calibrated bands; `#extremeEnabled` (`:375`) and `#DEFAULT_ENABLED_EXTREME_PACK` (`:371`) make them default-on. `run-config.ts:300` passes the enabled pack.
- `events.ts:301-340` rolls enabled extremes into triggered events with a magnitude from `eventSeverityMagnitude`.

## What is broken / missing for an AI agent

- Structure loss has no calibrated band: it reuses a private `MAX_STORM_STRUCTURE_DAMAGE_PCT = 40` and a separate fire literal 25, so an agent cannot forecast condition loss from the published extreme bands.

## How to fix

Add `structureConditionLossPct` to each extreme catalog entry and consume it in both storm and fire damage paths.
