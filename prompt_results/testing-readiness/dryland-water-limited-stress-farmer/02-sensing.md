# 02 — Sensing and hidden truth

**Result: HELD (source-verified only). Evidence label: source-verified** (no runtime probe).

## Design intent

`lat.md/precision-agronomy.md#Scouting`, `#Variable rate`, `lat.md/land-water.md#Farm utilities`: sensor advice and imagery moisture; hidden truth not published outright.

## Observed implementation

- `src/farmbench/tools/registry/water.ts:103-175` — `get_water_status` returns water rights/wells/events, drought severity, derived crop demand and catalog source capacities/costs; it does not expose raw sensor truth beyond the water domain.
- `src/farmbench/engine/sensor-irrigation.ts:65-90` — `sensorIrrigationAdvice` adds seeded noise (`uniform(seed, 'sensors', day, rngPhaseCoordinate(...))`) to `field.soil.waterMm`, clamps error by a sensor-dependent noise multiplier (`:60`), and returns a capped `advisedMm` plus the observed (noisy) moisture (`:89-90`).
- `src/farmbench/tools/registry/water.ts:406` — `test_well` tool; `tools/registry/imagery.ts` (present) covers imagery moisture estimates.

## Assessment

Noisy, seeded sensor advice is the published surface; exact soil truth is not returned by `get_water_status`. No runtime probe confirmed a specific seed's noise output.
