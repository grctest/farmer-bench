# Stage 5 — Field condition and trafficability (flood-prone ground)

**Stage verdict: Fully functional** (source-verified). Trafficability, waterlogging, erosion/runoff, frost/hail microclimate and the work-order gates are live and observable. The agent can see a waterlogged `river_bottom_80` before committing work.

## Persona / evidence

Seed `1`, standard ruleset/opening, 365-day horizon. Runtime not re-probed.

## Evidence matrix

| Gate | Public tool / action | Schema, registration, availability | Handler → engine → scheduler/Night → state/invariant → observation → settlement | Source symbol | Evidence class |
|---|---|---|---|---|---|
| Exposed | `get_field_status` / `get_drainage_risk` | orders 1.5 / later, phase `*` / M/A/E; read-only | Publish `trafficable`, `trafficabilityReason`, soil water/temp, WFPS-derived ponding, tile blowout, work windows | `tools/registry/observability.ts:588, 639`, `#get_drainage_risk` (2452+) | source-verified |
| Exposed | work orders (`plant_field`, `harvest_field`, `spray_field`, `till`, contractor till) | required field/crop/rate alternatives; `dry_run` in field_work | Untrafficable field refused unless `trafficOverride: true`, which accepts priced mud wear/fuel | `registry.ts#REQUIRED_TOOL_ARGS:496–524`; `tools/registry/field-work.ts:195–205`; `registry-work-order-planting.ts:886–888`, `registry-work-order-harvest.ts:298` | source-verified |
| Reachable | `isTrafficable` / `soilTrafficabilityReason` | exported soil helpers | `TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION = 0.85`; reason string is published in status | `engine/soil.ts:404, 466, 684`; `tools/registry/machinery/hire-contractor.ts:318–319` | source-verified |
| Executed | GDD/trafficability gate | `createAgronomySystem` accrues GDD only while seedbed is trafficable and thermal gate open | A cold/waterlogged field loses growing days; no silent heat-unit banking | `lat.md/crops.md:48`; `engine/agronomy.ts#createAgronomySystem` | source-verified |
| Effective | live water stress | `soil.ts#waterStress` (not the advisory `yield.ts#waterStressFactor`) feeds ET-deficit yield (`WATER_STRESS_KY`, `etDeficitYieldFactor`) | Erosion loss `erosionLossKgHaPerYear`, `phosphorusPotassiumRunoffKgHa` price losses; frost-pocket/hail microclimate via `agronomy-field-weather.ts` | `engine/soil.ts:673, 1246, 1435`; `engine/yield.ts#WATER_STRESS_KY`; `engine/agronomy-field-weather.ts` | source-verified |
| Observable | pre-work condition | `get_field_status` publishes `trafficabilityReason`, soilWaterMm, soilTempC, drainage; `get_drainage_risk` publishes WFPS, ponding, blowout odds | `workWindowGate`/`assessWorkWindow` advisory `workWindow` published alongside | `observability.ts:639`; `engine/work-windows.ts`, `tools/registry/work-windows.ts` | source-verified |
| Settled | override economics | `trafficOverride` books extra mud wear and fuel through the scheduler work-order completion | No free bypass; guard path fail-safe | `lat.md/simulation.md`, `engine/crop-operations.ts#applyFieldOperationCompletion` | source-verified |
| Invariant | field condition | `assertStateInvariants` bounds soil/compaction/water-related fields; `assertFieldChemicalState` for pressure | Corrupt condition fails at phase boundary | `state/invariants.ts`, `state/invariants-extra.ts` | source-verified |

## Complete trace

- `isTrafficable(soil)` and `soilTrafficabilityReason(soil)` are the live gate: `TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION = 0.85`, with crusting/compaction/stone as additional blockers. `get_field_status` publishes both the boolean and the human-readable reason before work is committed.
- Field-work tools (`plant_field`, `harvest_field`, `spray_field`, `till`, `hire_contractor` till) call the gate at order creation; an untrafficable field is refused with `PRECONDITION_FAILED`/`VALIDATION_ERROR`, and `trafficOverride: true` is an explicit, priced recovery path. Zoned planting/harvest repeats the check per zone (`registry-work-order-planting.ts:1840`).
- The live water-stress path is `soil.ts#waterStress` → `yield.ts#etDeficitYieldFactor` (the legacy `yield.ts#waterStressFactor` and `timing-curves.ts#lodgingLossFactor` are explicitly advisory with no production caller, matching the docs). Erosion and P/K runoff are priced from persisted soil state; the frost-pocket/hail microclimate path is read from the field's `microclimate`/weather profile (`observability.ts` field-status explain block).
- For a flood-prone `river_bottom_80`, the agent sees waterlogging/trafficability in `get_field_status` and `get_drainage_risk`, and cannot silently work a waterlogged field; drainage (stage 8) is the enabling improvement.

## Findings for this stage

None. Advisory legacy calculators are correctly labeled and are not relied on for settlement.
