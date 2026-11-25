# Stage 1 — Field location and zones

**Design intent.** `lat.md/spatial-realism.md#Field zones` and `lat.md/weather.md#Field weather` say each field has a stable position/zones and the agent can read where it sits.

**Exposed / reachable / functional**

- `get_field_status` (`src/farmbench/tools/registry/observability.ts:184`) lists field IDs, acres, zones (`include_zones`), soil class and drainage. `get_zone_detail` (`observability.ts:380`) and `get_management_zones` expose zone geometry/acres.
- `get_field_microclimate` (`observability.ts:982-1049`) returns each field's persisted profile, **resolved location** (`locationM`) and local-vs-regional weather (rain/temperature/wind), plus the work-window verdict. Schema key `fieldId` is generated.
- `buildObservation` fields include zone-aware soil/stand projections (`src/farmbench/engine/observe.ts:1277-1282`, `observe-views.ts:1139-1219`).
- `fieldLocationFromId` (`src/farmbench/engine/weather.ts:1132-1144`) deterministically maps a field ID to an x/y position in a ±5 km box; `fieldWeatherProfileForField` (`:670-682`) resolves the same location when no explicit profile exists.

**Broken / missing for an AI agent**

- The agent can **read** locations but cannot **set** them: `field.microclimate` has no writer anywhere in `src/farmbench/tools` (grep finds only the type declaration at `weather.ts:92-100`, observation reads and a weather read in `field-work.ts:474`). Positions are fixed by ID hash, so there is no tool to move/relocate a field or author a location profile.
- `get_field_microclimate` exposes `locationM` but not the convective correlation or which fields are nearby, so an agent cannot compute exposure without doing the geometry itself.

**Fix.** Add a `set_field_microclimate` tool that writes bounded `locationM`/profile values (priced, phase-gated), and include pairwise distance/correlation in `get_field_microclimate`.
