# Stage 1 — Field location and zones

Scope: does the agent see where each field sits, its zones, and the geometry the convective draw is evaluated against?

## Promise from the docs

- `lat.md/spatial-realism.md` — a field splits into 1–6 zones (`FIELD_ZONES_MAX`), with a 1 m grid and a frozen geometry; `lat.md/weather.md` — the default field geometry is derived rather than persisted and `fieldLocationFromId` hashes the field id into a ±5,000 m centroid; `lat.md/precision-agronomy.md` — management zones come from soil tests/VRA; `lat.md/tool-catalog.md` — observation tools expose field status and zone detail.

## What the code actually does

- `src/farmbench/engine/weather.ts#fieldLocationFromId` hashes the field id to a stable `{xM, yM}` in ±5,000 m; `#fieldWeatherProfileForField` resolves a persisted `microclimate.locationM` and falls back to the derived centroid.
- `src/farmbench/engine/scenario.ts#attachRealismZonesToField` attaches `zones`, `gridRef`, `zoneSoils`; it is called only from the scenario opening (`#buildStartingState`). `#buildGridRefForField` has exactly one caller (`attachRealismZonesToField`).
- `src/farmbench/engine/field-zones.ts#createFieldZones` (the writer behind `define_management_zones`) commits `zones`, `zoneSoils`, `zoneHistories` — it does **not** add a `gridRef`.
- `src/farmbench/tools/registry/leases.ts#buy_land` and the `create_lease` handler create a new field with `id`, `parcelId`, `acres`, dimensions and soil only — no `zones`, no `gridRef`.
- `src/farmbench/tools/registry/quotes.ts#getSpatialExposure` returns `fields[].locationM` plus pairwise distance/correlation; `#setFieldMicroclimate` persists a bounded `locationM`.
- `src/farmbench/tools/registry/observability.ts#getFieldStatus` returns field id/acres/soil/water/rain totals and zone descriptions, but **not** `locationM`, `microclimate` or `weatherOutlook`.
- `src/farmbench/engine/observe-views.ts#projectFieldBlocks` (reached from `src/farmbench/engine/observe.ts#buildObservation`) publishes `locationM`, `microclimate`, `weatherOutlook.convectiveCellIntensity` and `weatherOutlook.convectiveCorrelation` for every field.
- `src/farmbench/tools/registry/observability.ts#getFieldMicroclimate` publishes each field's profile, resolved location, local vs regional rain and the smoke/lightning work-window verdict.

## Runtime probe (seed 1, `runtime-probed`)

- `get_field_status` on the opening state returned `F-001` (40 acres) with full soil/zone data but no location field.
- `get_spatial_exposure` returned `F-001` at `(-1857, -2193)`.
- `get_observation` returned `F-001.locationM` and `weatherOutlook` with `convectiveCellIntensity: 0.891` and `convectiveCorrelation: 0.451`, `enablingTool: 'get_weather_forecast'`.
- `buy_land` of `crp_ready_strip_35` created `F-002` at `(-4238, -515)`; `get_spatial_exposure` reported `distanceKm: 2.91`, `correlation: 0.710`.
- `get_field_status` after the purchase showed `F-002` with `gridRef` absent and `zones` absent; `define_management_zones` added two zones to `F-002` but a follow-up `get_fields`/`get_observation` showed `gridRef` still absent.

## What works

- Every field the agent owns has a visible, deterministic location (`get_spatial_exposure`, `get_observation`, `get_field_microclimate`).
- Zone layout is exposed for zones that exist (`get_field_status` zone rows, `get_zone_detail`); the opening field carries two zones and a grid.
- Locations are stable across calls and across replays (FNV-1a hash of field id).

## What is broken or missing

1. **Acquired fields have no grid geometry** (F-01, High). `buy_land` and `create_lease` never call `attachRealismZonesToField`; `define_management_zones` never adds a `gridRef`; no public tool can add one. `gridTickEnabled` (`src/farmbench/engine/spatial/grid-tick.ts`) requires a `gridRef` and `zones`, and `applyGridTickToState` skips fields missing either — so per-cell weather, hail-swath resolution and `gridQualityFactorFor` apply only to the opening field.
2. **`get_field_status` hides location and weather** (F-05, Medium). The primary field tool never makes the centroid visible; discovery relies on `get_spatial_exposure`/`get_observation`/`get_field_microclimate`.
3. **Zone geometry is not exposed** (F-07, Low). `get_zone_detail` exposes zone cell counts and carpet indices, but not the row-strip range `zoneStripsForField` uses, so the agent cannot tell which zone a storm band will cross.
4. **`set_field_microclimate` treats location as a free editable coordinate** (F-04, Medium): a ±5,000 m relocation with no ledger charge (see 04 and findings).

## Fixes

- In `buy_land` and the `create_lease` handler, and in `field-zones.ts#createFieldZones`, attach `gridRef` via `buildGridRefForField` (or call `attachRealismZonesToField` when zones are created). Add a regression test that a bought field is gridded and appears in `lastGridTickStats()`.
- Extend `observability.ts#getFieldStatus` rows with the same `locationM`/`microclimate`/`weatherOutlook` fields `projectFieldBlocks` already assembles.
- Add `rowStart`/`rowEnd` (or `stripWidthM`) to `get_zone_detail`'s `grid` block from `zoneStripsForField`.
- Decide whether `set_field_microclimate.locationM` is scenario-only or a priced operation; either way, document it and keep read-path and grid geometry consistent.

## Evidence

- `Runtime-probed`: field locations, `get_spatial_exposure` pair, bought-field `gridRef` absence, zone commit not attaching a grid.
- `Source-verified`: `fieldLocationFromId`, `attachRealismZonesToField`, `buildGridRefForField` single caller, `createFieldZones`, `buy_land`/`create_lease` field literals, `gridTickEnabled`, `getFieldStatus`, `projectFieldBlocks`.
