# Stage 1 — Field location and zones

**Verdict: EXPOSED, REACHABLE, FUNCTIONAL.**

- `get_field_status` (`src/farmbench/tools/registry/observability.ts:435-`) returns per-field rows plus optional zone rows (`include_zones`). `buildObservation` publishes `locationM: { xM, yM }` for each field (`src/farmbench/engine/observe-views.ts:1918-1934`) via `fieldWeatherProfileForField` (`src/farmbench/engine/weather.ts:789-800`), which uses the persisted `field.microclimate.locationM` or falls back to `fieldLocationFromId`.
- `fieldLocationFromId` (`weather.ts:1253-1265`) hashes the field id with FNV-1a into two ±5,000 m centroid coordinates — deterministic and uncaller-supplied, so an agent cannot fake proximity.
- Zone/grid truth is documented in `lat.md/spatial-realism.md#Field zones` / `#Grid truth` and gated behind `--ruleset realism_v1` (root `README.md:13-14`); standard runs keep field-level weather.

**Caveat:** the centroid is derived from the ID, not from a real parcel geometry, so "neighbouring fields" are neighbours by hash proximity. Source-verified; not a blocker for the lens but a fidelity limit.
