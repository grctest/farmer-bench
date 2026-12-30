# Field soil texture orientation

## Scope

Does the agent see each field's texture and its derived water properties?

## What works

- `createSoil` seeds `texture`, `fieldCapacityMm` and `wiltingPointMm` from the texture tables; `fieldCapacityMmForTexture` and `wiltingPointMmForTexture` are the single authorities (`src/farmbench/engine/soil.ts#createSoil`, `#fieldCapacityMmForTexture`, `#wiltingPointMmForTexture`).
- The observation payload for each field publishes `soilTexture`, `fieldCapacityMm`, `wiltingPointMm`, `hydraulicConductivityMmPerHour` and `infiltrationCapacityMmPerHour` (`src/farmbench/engine/observe-views.ts`, part of `buildObservation`). Verified at runtime on seed `1`: `soilTexture: "loam"`, `fieldCapacityMm: 200`, `wiltingPointMm: 80`, `hydraulicConductivityMmPerHour: 26.05`, `infiltrationCapacityMmPerHour: 52.1`.
- `get_field_status` returns `soil.texture`, `soilWaterMm`, `waterFilledPoreSpace` and `trafficabilityReason` (`src/farmbench/tools/registry/observe.ts#getFieldStatus`).
- `get_soil_report` / `get_soil_status` return `soilClass`, `soilClassYieldMultiplier`, `soilClassCeilingProvenance` and a low-confidence `coarseEstimate` carrying `texture`, `basis: "soil_texture_initial_conditions"` and a limitation, until a lab result exists (`src/farmbench/engine/soil-test.ts#createSoilClassCoarseEstimate`).
- `get_observation` (the full transcript read) includes the derived water fields per field.

## What is broken or missing for an agent

1. **Primary soil read rejects field scoping.** `get_soil_report { fieldId: "F-001" }` returns `VALIDATION_ERROR: must NOT have additional properties`. The handler reads `fieldId`/`field_id`, but the tool has no hand-written schema and the generated fallback excludes both keys. Only the `get_soil_status` alias admits `field_id`. An agent that filters the soil report by field is bounced to a validation error.
2. **Derived properties are not on the field-scoped read tools.** `get_field_status` and `get_soil_report` show texture, but not field capacity, wilting point, conductivity or infiltration capacity. Those exist only on the full `get_observation`/transcript field record.
3. **Evidence status is mostly untracked.** The field observation computes `evidenceStatus` from `soil-<texture>-field-capacity-mm` (`src/farmbench/engine/observe.ts`), but the source/provisional registers contain only `silt_loam` rows. On the opening loam field the probe returned `evidenceStatus: "untracked"`; only `silt_loam` resolves to `provisional`. Wilting point, hydraulic conductivity and infiltration capacity have no per-property evidence flags at all (and infiltration has no register id).
4. **The coarse texture prior is static initial conditions.** `get_soil_report`'s `coarseEstimate` is derived from `createSoil(texture)` (OM 3%, initial P/K), so its analytes differ from the live field (OM 4.2%, P 38, K 200). It is labelled low-confidence and disclaimed, so this is honest, not wrong — but an agent should not read it as a lab result.

## Evidence

- Evidence class: `source-verified` + `runtime-probed`.
- Runtime: `get_field_status`, `get_soil_report {}`, `get_soil_report {fieldId}`, `get_soil_status {field_id}`, `get_observation` against seed `1`.
- Source: `src/farmbench/engine/soil.ts`, `src/farmbench/engine/observe.ts`, `src/farmbench/tools/registry/observe.ts`, `src/farmbench/catalog/provisional.ts`, `src/farmbench/catalog/source-register.ts`.

## Status

- Outcome: **partial** — the agent can see texture and derived water properties on the full observation, but field-scoped soil reads and evidence flags are incomplete.

