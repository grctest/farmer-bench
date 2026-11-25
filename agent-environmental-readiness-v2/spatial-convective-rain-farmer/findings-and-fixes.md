# Findings and fixes — spatial-convective-rain farmer

## Severity-ranked findings

### H-1 (High) — No tool makes field location/diversification an agent decision
**Evidence:** `FieldWeatherProfile.locationM` is declared at `src/farmbench/engine/weather.ts:594-605`; positions are derived from field-ID hashes by `fieldLocationFromId` (`:1132-1144`); grep across `src/farmbench/tools` finds no writer of `field.microclimate` (only reads at `registry/observability.ts:982-1049` and `registry/field-work.ts:474`).
**Why it blocks:** The agent can read where fields sit but cannot spread or concentrate them, so the scenario's central lever (diversification) is unavailable through the public tool surface.
**Fix:** Add a bounded, priced `set_field_microclimate`/field-siting tool writing `locationM` and a `get_spatial_exposure` read returning pairwise distances and `convectiveRainCorrelation` values.

### M-1 (Medium-High) — `cellWeatherInputs` has no distance decay and is realism_v1-only
**Evidence:** `src/farmbench/engine/spatial/weather-field.ts#cellDelta` precip factor is per-cell uniform noise `0.9 + 0.2*uniform` (`:111-112`); `cellWeatherInputs` (`:140-155`) never calls `convectiveRainCorrelation`; its caller `src/farmbench/engine/spatial/grid-tick.ts:577` is gated by `gridTickEnabled` (`:291`, `:817`), so standard runs never use it.
**Why it blocks:** Sub-field rain is uncorrelated noise rather than distance-decayed convective rain, and the agent's default standard run cannot access cell-level weather at all.
**Fix:** Derive the cell precip factor from the same convective cell/correlation used in `fieldWeather`, and expose a bounded cell-weather read tool for realism runs.

### M-2 (Medium) — Storm geometry is hidden from observation/reads
**Evidence:** `convectiveCellForDay` (`weather.ts:280-296`) and `convectiveRainCorrelation` (`:634`) are computation-only; `buildObservation` weather (`observe-views.ts:1000-1051`) publishes none of cell centroid/intensity/correlation; `get_field_microclimate` publishes resolved locations but no pairwise exposure.
**Why it blocks:** An agent cannot plan a diversified footprint before rain settles.
**Fix:** Publish cell intensity and per-field correlation in the weather view and `get_field_microclimate`.

### M-3 (Medium) — `SPATIAL_WEATHER_CORRELATION` countywide thresholds are dead
**Evidence:** `src/farmbench/engine/calibrated-weather.ts#SPATIAL_WEATHER_CORRELATION` (`:236-240`) and `#spatialCorrelationPasses` (`:253-262`) have no production caller; only `convectiveRainDecayKm` is consumed (`weather.ts:634`).
**Why it blocks:** Part of the calibrated spatial-correlation contract is inert and cannot be audited or scored.
**Fix:** Wire the 0.98 temperature/solar minima into a documented calibration check exposed via `get_climate`, or remove them from the published contract.

### M-4 (Medium) — No spatial-diversification profit proof
**Evidence:** `ENVIRONMENTAL_LENSES` (`lifecycle-drivers-environmental.ts:6-12`) has no spatial lens; seed 1 is unprofitable (`docs/reference/scripted-year-baseline.json:16-21`).
**Why it blocks:** No fixed-seed year shows that diversification pays.
**Fix:** Add a paired clustered-vs-spread scenario with published NAV/variance delta on a profitable seed.

### L-1 (Low) — Settlement and read composition are not a single choke point
**Evidence:** Settlement calls `weatherForRunDay` then `fieldWeather` (`agronomy-field-weather.ts:61-67`), while `weatherForField` (`weather.ts:685-708`) is used only by `registry/observability.ts:1007`.
**Why it blocks:** A future change to one path could silently desync observation from settlement.
**Fix:** Route both through `weatherForField`.

## Resolved since the prior audit

- **Distance-decay correlation was test-only; now live.** `convectiveRainCorrelation` is called by `fieldWeather` (`weather.ts:634`) and that function is called in the live agronomy tick (`agronomy-field-weather.ts:61-67`, `agronomy.ts:1244`).
- **Per-field rain was independent noise; now cell-correlated.** `fieldWeather` computes `precipFactor` from field-to-cell distance (`weather.ts:632-640`), so neighbours flood/dry together.
- **No spatial tool view; now readable.** `get_field_microclimate` publishes resolved locations and local-vs-regional weather (`observability.ts:982-1049`); `get_zone_detail`/`get_management_zones` expose zones.
- **`cellWeatherInputs` now has a live caller** in the realism grid tick (`grid-tick.ts:577`), though only under realism_v1.

## Recommended fix order

1. H-1 (add the siting/microclimate tool + exposure read) — the core decision is otherwise impossible.
2. M-1 (distance-decayed cell weather).
3. M-2 (publish storm geometry).
4. M-3 (wire/remove countywide thresholds).
5. M-4 (paired profit counterfactual).
6. L-1 (single weather choke point).
