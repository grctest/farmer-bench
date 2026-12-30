# Stage 4 — Diversified versus concentrated exposure

Scope: does spreading fields change correlated flood and dry risk at settlement?

## Promise from the docs

`lat.md/weather.md` and `lat.md/spatial-realism.md` — each field resolves weather from its own centroid; `lat.md/tool-catalog.md` — observation exposes the spatial reads. The audit prompt expects the agent to map fields, draw correlated storms, compare a diversified footprint against a concentrated one, and let settlement price the difference.

## What the code actually does

- `src/farmbench/tools/registry/quotes.ts#getSpatialExposure` is the comparison tool: it returns `fields[].locationM`, every pair's `distanceKm` and `convectiveRainCorrelation` value, and `averageCorrelation` (1 when fewer than two fields).
- `src/farmbench/tools/registry/quotes.ts#setFieldMicroclimate` persists a bounded `locationM` (±5,000 m) plus elevation/frost/drydown/hail profile. It writes no ledger entry, although its description says "priced" — it is a free relocation knob.
- `src/farmbench/engine/observe-views.ts#projectFieldBlocks` publishes per-field `convectiveCorrelation` and `convectiveCellIntensity` in `weatherOutlook`, so a diversified vs concentrated comparison is readable without buying a paid read.
- `src/farmbench/engine/observe.ts#buildObservation` carries the field blocks; the dispatcher fills `options.seed` from the session seed, so `weatherOutlook` is always populated in a session.
- There is **no** correlation term in `agg`/yield settlement: `rg` finds no `correlat`-dependent settlement outside `calibrated-weather.ts`/`weather-field.ts`/`weather.ts`. Diversification acts only through the per-field weather values that feed `settleFieldWeatherAndSoil` and the per-cell grid.

## Runtime probe (seed 1, `runtime-probed`)

| Check | Result |
|---|---|
| Starting field | `F-001` at `(-1857, -2193)` |
| After `buy_land(crp_ready_strip_35)` | `F-002` at `(-4238, -515)`, `2.91 km`, `correlation 0.710` |
| After `set_field_microclimate(F-001, {xM:4000, yM:4000})` | `get_spatial_exposure` returned the new location; `get_field_microclimate` returned the new profile |
| Seed-1 seasonal rain, 6 candidate fields | totals 207.9–228.8 mm, wet days 76–77, max dry streak 14 for every field |
| Daily precipitation Pearson r (pairs 2.5–6.2 km apart) | 0.973–0.996 |
| 120-day fallow soil-water divergence (10 km pair) | max 0.9 mm, mean 0.03 mm |

## What works

- The agent can read locations, pairwise distance and the implemented correlation `r(d)` before settlement, and can see how an edit moves `averageCorrelation`.
- Field ids hash to different centroids, so a multi-parcel operation already produces a spatially spread footprint (six candidate fields range from 2.5 km to 6.2 km from `F-001`).
- `weatherOutlook.convectiveCorrelation` is exposed on every field of the observation, with `enablingTool: 'get_weather_forecast'`.

## What is broken or missing

1. **Wet/dry timing is not decorrelated** (F-02, High). Because `dailyWeather` yields one shared `isWetDay`, a dry spell or wet week is identical everywhere; `fieldWeather` only scales amount by the convective share. The observed 14-day dry streak is identical for all six fields, and daily precipitation r is 0.97+. Diversification changes amount, not flood/dry timing — so the later-stage claim that spreading fields changes correlated flood and dry risk is only weakly true.
2. **Relocation is free and can zero hail** (F-04, Medium). `set_field_microclimate` allows any `locationM` inside ±5,000 m and `hailRiskMultiplier: 0` with no cost or validation against parcel truth; it is documented as "priced" but no ledger call exists. An agent can dial its own correlation exposure and hail exposure.
3. **No parcel-level spatial choice before purchase** (Low). The parcel catalog exposes no coordinates or expected field id/location; the agent only learns a new field's centroid after paying for it, unless it edits `locationM`.
4. **No diversification metric** (Low). `get_spatial_exposure` returns `averageCorrelation` but not a labelled diversified-vs-concentrated verdict or pairwise spread summary the agent can act on.
5. **Location edit does not always reach settlement** (F-04, Medium): with `microclimateGridCouplingEnabled` off (default), `locationM` reaches the scalar field weather but not the grid cell geometry.

## Fixes

- Address F-02 in `weather.ts#fieldWeather`/`dailyWeather`: draw the convective wet/dry component spatially (per field or per cell) and keep only the stratiform share shared; add a far-field diversification test.
- Price or constrain `set_field_microclimate.locationM` and `hailRiskMultiplier`; validate against the parcel's published geometry; update the description to say whether it is a scenario override or a real decision.
- Publish the parcel's future field id / location in the parcel catalog or a lease quote so the agent can compare footprints before buying.
- Add a diversification summary (mean pairwise correlation, min distance, spread) to `get_spatial_exposure`.

## Evidence

- `Runtime-probed`: `get_spatial_exposure` after purchase and relocation; seed-1 seasonal rainfall and Pearson correlation; 120-day soil-water divergence.
- `Source-verified`: `getSpatialExposure`, `setFieldMicroclimate`, `projectFieldBlocks`, `buildObservation`, search for correlation outside weather modules.
