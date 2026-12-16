# Stage 1 — Orientation

Question: does the yard readout expose containment state, ditch proximity and the last rain event?

## What works

- **source-verified** `get_drainage_status` exposes tile, outlet, waterway and pond state per field, and the weather slice exposes the day's rain; `get_field_status` shows soil water and trafficability.
- **source-verified** `waterwayFraction` and `waterwayCondition` on the drainage record describe the ditch-side waterway, and `manureStorageFor` exposes stored manure levels.
- **source-verified** community status exposes neighbours and standing, so the ditch's downstream neighbours are visible.

## Gaps

- **source-verified** there is no persisted yard containment state at all: `DrainageContainmentInput` is a parameter of `advanceDrainageNight`, not a farm field, and no tool writes it. The agent cannot see or set whether its yard is contained.
- The ditch's location/water body is a catalog neighbour, not tied to the yard.

## Fix

- `src/farmbench/engine/state/field-state.ts` (or the drainage seam): add `yardContainment` (`contained`, `runoffTowardDitch`, `lastRainMm`) and expose it through `get_drainage_status` plus a `manage_water_ops` action.
