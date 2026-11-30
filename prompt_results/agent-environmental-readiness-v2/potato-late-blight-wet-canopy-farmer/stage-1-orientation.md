# Stage 1 — Orientation

**Verdict: Functional — the agent can see blight pressure and a forward cure grade before lifting.**

## Design intent

`lat.md/crops.md#Crop quality and rotation memory` says rotation history and crop-specific quality models turn field management into grades. `lat.md/precision-agronomy.md#Pest pressure` and `lat.md/weather.md#Daily weather` promise seeded pressure inputs an agent can plan against. `lat.md/tool-catalog.md` lists `get_field_status` and `scout_field` as the grounding reads.

## What works

- [source-verified] `settleFieldWeatherAndSoil` writes `field.cropQuality.blightPressure` at night from the live pressure helper (`agronomy.ts:1019-1031`, `:1045-1048`); `field-state.ts:420` types the field.
- [source-verified] `get_field_status` publishes `blightPressure` on its field row (`tools/registry/observability.ts:766-779`, `:972`).
- [source-verified] `buildObservation` publishes `cureForecast` built by `potatoFieldCureForecast` (`observe-views.ts:90`, `:1495-1509`); the forecast reuses `potatoCureOutcome` (`crop-quality.ts:205-232`) so the displayed grade and settlement share one curve.
- [source-verified] `scout_field` publishes `blightPressure` plus an explicit `blightPressureSource` (`tools/registry/field-work.ts:596`, `:657-658`), and the climate read exposes regime/wet history via `get_climate` (`tools/registry/advanced-systems.ts`).

## What is broken or missing for the agent

- [source-verified] The field read publishes the pressure *value* but not the pressure window (`pressureWindowStartDay/EndDay`) that the harvest timing adjustment later uses; the agent cannot see, before spraying, which completion day will be treated as protected (P-01).
- [source-verified] Wet-canopy exposure is single-day: `potatoBlightPressure` reads one day's `tMinC/tMaxC/precipMm` (`crop-quality.ts:50-89`), with no consecutive-wet-day accumulation in published state (P-03).

## How to fix

- Persist a `blightPressureWindow` alongside `cropQuality` when a protectant completes and echo it on `get_field_status`/`scout_field`, with `enablingTool: 'spray_field'` (P-01).
- Add a bounded multi-day wetness accumulator to `field.cropQuality` and feed it as an extra argument to `potatoBlightPressure` (P-03).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Field readout exposes wet-canopy days, history and pressure via alerts; no change this pass.
