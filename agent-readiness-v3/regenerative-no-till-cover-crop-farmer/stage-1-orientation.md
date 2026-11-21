# Stage 1 — Orientation

"Can the agent see which fields are eligible for no-till, and read the rotation/soil history and budgets before acting?"

## Intended behavior

The agent grounds every decision in public observation reads before mutating state. `lat.md/crops.md#Tillage strategy and field plans` says tools `set_tillage_system`, `record_crop_plan` and `get_field_budget` expose whole-field strategy and budgets, while `lat.md/tool-catalog.md#Observation and memory` says `observeToolEntries` and `observabilityToolEntries` expose farm and document reads. `lat.md/land-water.md#Crop history and rotation` and `lat.md/crop-operations.md#Harvest losses and field history` say bounded field history drives rotation penalties and acceptance. `lat.md/crops.md#Crop quality and rotation memory` prices tight rotations through pathogen and weed pressure.

## What works now (verified, seed 1)

- `get_field_status` returns a paginated, per-field row with acres, trafficability, soil water/temp, GDD, crop, `fieldHistory` (last four seasons) and `cropQuality` (`src/farmbench/tools/registry/observability.ts:91-205`). Probe: `get_field_status({ field_id: 'F-001', include_zones: false })` returned `OK` with the full row.
- `get_crop_guide` returns the corn GDD target (1425) and a bulletin including intercropping guidance (`src/farmbench/tools/registry/observability.ts:1005`; probe confirmed).
- `get_field_budget` returns `plan: null` before any plan is filed and the latest plan + budget afterward (`src/farmbench/tools/registry/field-work.ts:1280-1301`; probe confirmed).
- `get_observation` now carries the regenerative fields: `tillageSystem`, `compaction`, `soilNitrateKgHa`, `residueKgHa`, `amendmentCount`, `intercropCompanion` on each field (`src/farmbench/engine/observe.ts:169-186` interface, `:643-682` builder; exposed by `src/farmbench/tools/registry/observe.ts:247-273`). Probe: after `set_tillage_system('no_till')`, `get_observation.fields[0]` contained `tillageSystem: 'no_till'` and `soilNitrateKgHa: 35`.
- Status-read schemas accept `fieldId` and `field_id` via `COMMON_TOOL_ARG_KEYS` and `fallbackArgKeysFor` (`src/farmbench/tools/input-schema-fallbacks.ts:24-155`), so a native tool caller can express the orientation args. This closes v1 RN-5.

## What is broken / missing now

- **RN-4 residual / RNV-2 (Low):** `get_field_status` — the primary per-field orientation tool named in the prompt — still omits every regenerative field. The probe row after setting no-till contained none of `tillageSystem`, `compaction`, `amendmentCount`, `intercropCompanion`, `soilNitrateKgHa`; those exist only in `get_observation`. An agent that orients with `get_field_status` cannot see which fields are no-till or carry a cover. Code: `getFieldStatus` row builder at `src/farmbench/tools/registry/observability.ts:130-192` (ends at `sensor`, no regenerative keys).
- `plowRequiredNext` in the `get_field_status` row (`observability.ts:178`) is a legacy flag unrelated to the new `tillageSystem` policy, so there is no single "is this field no-till eligible" field; eligibility is implicit in the absence of a conflicting policy.

## Exact fixes

1. Extend the `get_field_status` row builder at `src/farmbench/tools/registry/observability.ts:158-192` to spread the same conditional keys as `buildObservation` (`tillageSystem`, `compaction`, `soilNitrateKgHa`, `residueKgHa`, `amendmentCount`, `intercropCompanion`) from the field. Source of truth is `src/farmbench/engine/observe.ts:664-681`; extract a shared `regenerativeFieldProjection(field)` helper so the two tools cannot drift again.
2. Add an `eligibleForNoTill: boolean` derived from `field.tillageSystem === undefined || field.tillageSystem === 'conventional'` (and no active `energyUse`/`enterpriseUse`) so an agent can answer the prompt's eligibility question directly.
3. Keep the fallback-schema tests (`tests/unit/tools/wave-a-schema-fallbacks.test.ts`) green; add one asserting the new `get_field_status` keys appear after `set_tillage_system` / `apply_soil_amendment` / `plant_intercrop`.
