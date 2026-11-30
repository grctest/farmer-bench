# Stage 6 — Differential harvest

**Verdict: Possible, but profile defaults are narrow and reads are asymmetric.**

## Design intent

The agent should sequence fields differently and see yield and moisture settle accordingly under the same regional forecast.

## What works

- [source-verified] Field id -> stable centroid (`fieldLocationFromId`) and per-field weather/hail/frost give two fields different physical outcomes; `set_field_microclimate` lets the agent author profiles; frost harvest gate now returns `FROST_RISK` on both order paths.

## What is broken or missing for the agent

- [source-verified] Only `F-001` ships profiled (`scenario.ts:528`), and the resolved drydown default is 0 (`weather.ts:810`), so differential harvest mostly requires an explicit paid tool call (L6, M2).
- [source-verified] The general observation hides implicit profiles while `get_field_microclimate` shows them (M5), so comparing fields via `get_field_status` alone understates differences.

## How to fix

- Derive profiles for all fields and always publish the resolved profile in `FieldObservation`.

## Renewal (current source)

Stage is possible but narrow: per-field weather/hail/frost and live frost harvest gates give real divergence, and drydown now resolves at settlement, but only `F-001` ships profiled (F3) and `get_field_status` hides implicit profiles (F2).
