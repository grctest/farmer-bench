# Verification

Evidence ledger recorded on 2026-12-28 against the current `src/` and `lat.md/` tree (Bun 1.5.0). Runtime probes used fixed seed `1` and the public dispatcher/engine; no model provider was called.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Notes |
|---|---|---|---|---|
| `src/farmbench/engine/calibrated-weather.ts#convectiveRainCorrelation` | yes | yes | yes | `exp(-d/8.5)` |
| `src/farmbench/engine/calibrated-weather.ts#SPATIAL_WEATHER_CORRELATION` | yes | yes | yes | 0.98 temp/solar floors, 8.5 km decay |
| `src/farmbench/engine/calibrated-weather.ts#assertSpatialWeatherCorrelationFloors` | yes | yes | yes | called from `weather.ts#createClimateSystem` |
| `src/farmbench/engine/weather.ts#fieldWeather` | yes | yes | yes | per-field convective blend |
| `src/farmbench/engine/weather.ts#fieldLocationFromId` | yes | yes | yes | FNV-1a centroid in ±5,000 m |
| `src/farmbench/engine/weather.ts#weatherYearFor` | yes | yes | yes | zero production callers |
| `src/farmbench/engine/spatial/weather-field.ts#cellWeatherInputs` | yes | yes | yes | fed by `grid-tick.ts#updateDirtyChunks` |
| `src/farmbench/engine/spatial/weather-field.ts#standardCellWeatherFor` | yes | yes | yes | test-only second authority |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | publishes `weatherOutlook` via `projectFieldBlocks` |

## Source files cited

- `src/farmbench/engine/calibrated-weather.ts`
- `src/farmbench/engine/weather.ts`
- `src/farmbench/engine/spatial/weather-field.ts`
- `src/farmbench/engine/spatial/grid-tick.ts`
- `src/farmbench/engine/agronomy-field-weather.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/engine/scenario.ts`
- `src/farmbench/engine/field-zones.ts`
- `src/farmbench/engine/run-config.ts`
- `src/farmbench/tools/registry/observability.ts`
- `src/farmbench/tools/registry/quotes.ts`
- `src/farmbench/tools/registry/leases.ts`
- `src/farmbench/tools/registry/advanced-systems.ts`
- `src/farmbench/tools/input-schema-fallbacks.ts`

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/weather.md` | yes |
| `lat.md/spatial-realism.md` | yes |
| `lat.md/precision-agronomy.md` | yes |
| `lat.md/crops.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/tool-catalog.md` | yes |

## Runtime probes (seed `1`)

| Probe | Result | Stage |
|---|---|---|
| `get_field_status` / `get_spatial_exposure` / `get_field_microclimate` / `get_observation` | All returned `OK`; `F-001` at `(-1857,-2193)`; observation carries `weatherOutlook.convectiveCellIntensity 0.891` and `convectiveCorrelation 0.451` | 1, 4 |
| `buy_land(crp_ready_strip_35)` | `F-002` at `(-4238,-515)`; 2.91 km, correlation 0.710; `gridRef` absent; after `define_management_zones`, `zones` 2, `gridRef` still absent | 1, 3 |
| `set_field_microclimate(F-001, {xM:4000,yM:4000})` | Persisted and reflected by `get_spatial_exposure` and `get_field_microclimate` | 4 |
| `convectiveRainCorrelation(d)` | 1.000 @0 km, 0.889 @1 km, 0.745 @2.5 km, 0.555 @5 km, 0.368 @8.5 km, 0.189 @14.14 km | 2 |
| Convective day `fieldWeather` | intensity 0.79, regional 2.1 mm → near 3.3, mid 2.4, far 1.4 mm | 2 |
| Seed-1 seasonal precipitation | 6 fields 207.9–228.8 mm, 76–77 wet days, 14-day dry streak everywhere; daily Pearson r 0.973–0.996 | 2, 4, 5 |
| 120-day fallow soil-water probe | max divergence 0.9 mm (10 km pair), 0.8 mm (200 m pair) | 3, 5 |
| `availableToolsForState('morning')` | includes `get_spatial_exposure`, `get_field_microclimate`, `get_field_status`, `get_observation` | 1, 4 |
| `runLensCounterfactual('spatial-convective-rain-farmer','1')` | delta 131,788 cents, `pass: true` (soil state patch, not a layout simulation) | 5 |

## Summary

- Missing source anchors: 0
- Zero-caller anchors: 0 (the former `weatherYearFor` was replaced by the published `weatherYear`; `standardCellWeatherFor` has a caller and shares `cellPrecipFactorFor`)
- Uncalled duplicate authority: 0
- lat.md references unresolved: 0
- Verdict: **Ready** (see [README.md](README.md)).

## Implementation verification (2026-12-30)

Targeted checks run after the implementation, with the current tree and Bun 1.5.0.

| Command | Result |
|---|---|
| `bun test tests/unit/engine/spatial-acquisition.test.ts` | 2 pass, 0 fail — bought/leased fields carry `gridRef`; zoned bought field appears in `lastGridTickStats()` and writes `gridQuality` |
| `bun test tests/unit/engine/weather-calibrated-live.test.ts` | 11 pass, 0 fail — includes the new far-apart decorrelation/dry-streak test |
| `bun test tests/unit/engine/weather.test.ts` | 29 pass, 0 fail — includes the `cellWeatherInputs` `CellWeatherDelta` test and shared blend |
| `bun test tests/unit/microclimate-tails.test.ts -t "cell inputs"` | 1 pass, 0 fail — `cellWeatherInputs` applies the supplied delta |
| `bun test tests/unit/engine/agronomy-environment-depth.test.ts -t "spatial weather"` | 6 pass, 0 fail — microclimate/ridge/flood spatial weather unchanged |
| `bunx biome check <17 touched files>` | 0 errors (6 pre-existing warnings) |
| Runtime probe (`createSession`/`invokeTool`): `get_field_status`, `get_zone_detail`, `get_spatial_exposure` | `get_field_status` exposes `locationM`/`microclimate`/`weatherOutlook.convectiveCorrelation`; `get_zone_detail` exposes `grid.strips` with `startRow`/`endRow`/`stripWidthM`; `get_spatial_exposure` exposes `diversification` and `microclimateGridCouplingEnabled: true` |
| `bun -e "lensCounterfactualSpec('spatial-convective-rain-farmer')"` | `proxy: true` with the explicit state-patch seam text |

No golden or reference hashes were regenerated (per task instruction). The stale `docs/reference/scripted-year-baseline.json` remains an intentionally recorded workspace artifact, not regenerated here.
