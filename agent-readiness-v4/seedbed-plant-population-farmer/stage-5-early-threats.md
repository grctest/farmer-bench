# Stage 5 — Early threats

Crusting, frost and population-based replant should be live, observable and actionable.

## Intended behavior

`lat.md/weather.md`, `lat.md/crops.md` advertise crusting/frost losses and replant signals.

## What works now (source-verified)

- **SB-02 FIXED:** `crustingEmergenceLossFraction` is called in the nightly `cropWeatherStress` (`src/farmbench/engine/crop-zones.ts:1286-1305`) and `get_replant_advice` (`src/farmbench/tools/registry/observability.ts:1188-1193`).
- **SB-03 FIXED:** `replantTriggered` is called at `crop-zones.ts:1306-1315` and `observability.ts:1184-1187`.
- Frost kill is live via `frostKillFactor` and the `FROST_RISK` gate at `src/farmbench/tools/registry-work-order-planting.ts:806-819`.

## What is broken or missing now

- **SB-05:** `frostRiskFlag` (`:851`) and `failedStandRisk` (`:817`) are written/returned but never rolled into an emergence-night outcome.
- **SB-08 residual:** `FROST_TENDER_CROPS` (`src/farmbench/engine/water-rights.ts:762`) still omits corn.

## Exact fixes

1. Roll the frost risk on first emergence or remove the dead flag; extend tender-crop scope for `corn_early`.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
