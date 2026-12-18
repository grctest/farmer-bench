# Stage 3 — Farming leased acres

**Persona:** pure tenant farmer (lease-only, zero owned acres).
**Evidence parameters:** seed `1` (declared, not executed), ruleset `realism_v1`,
opening `standard`, horizon 365 days / 1,460 ticks.
**Evidence classes used:** source-verified; no runtime probe.

## Scope

Take a leased field through the normal production loop: `order_input` →
`plant_field` → `irrigate_field` → `harvest_field`, with `activate_work_order`
binding the work order to real resources. Verify that a newly materialized
leased field enters the same agronomy/scheduler paths as the opening field, that
water is sufficient, and that no owned-land assumption blocks production.

## Tool surface

| Tool | Domain | Phase | Registration | Engine path |
| --- | --- | --- | --- | --- |
| `order_input` | markets | M/A/E | `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` | `placeInputOrder` → scheduled `input_delivery` |
| `plant_field` | field_work | M/A/E | `fieldWorkToolEntries` (order 11) | `createPlantingWorkOrder` → `applyPlantCompletion` |
| `irrigate_field` | field_work | M/A/E | `fieldWorkToolEntries` | `createIrrigateWorkOrder` + `assertIrrigationOrderGates` → `applyIrrigateCompletion` |
| `harvest_field` | field_work | M/A/E | `fieldWorkToolEntries` (order 18) | `createHarvestWorkOrder` → `applyHarvestCompletion` |
| `activate_work_order` | scheduler | M/A/E | `schedulerToolEntries` (order 12) | `activateOperationWorkOrder` → `activateWorkOrder` |

Every entry is provider-visible, phase-allowed in M/A/E, and free of a state
`prerequisite`. `availableToolsForState` applies only phase/domain gates; the
`farm` domain is always active.

## Trace

| Gate | Evidence | Class | Result |
| --- | --- | --- | --- |
| Exposed | unique registry names; work-order tools declare `inputSchemaGenerated` schemas from `fallbackArgKeysFor` | source-verified | Pass |
| Reachable | opening fleet is delivered and serviceable; opening cash 10,000,000 cents; seed arrives next morning as `input_delivery` (`NEEDS_INPUT_DELIVERY` refusal until then) | source-verified | Pass |
| Executed | `runScheduler` consumes the matching seed exactly once when a queued order binds, posts fuel and wear, and gates crop completion (`src/farmbench/engine/scheduler/index.ts#runScheduler`) | source-verified | Pass |
| Effective | `applyCropWorkOrderCompletion` settles plant/spray/fertilize/harvest into state; harvest mints graded lots via `harvestToInventory` | source-verified | Pass |
| Observable | `get_field_status`, `get_work_orders`, `get_observation` project stand, orders and capacity; `get_action_capacity` reports slots | source-verified | Pass |
| Settled/durable | work-order effects are keyed by order id; state invariants run after every dispatch (`src/farmbench/engine/state/invariants.ts#assertStateInvariants`) | source-verified | Pass |
| Repeatable | multiple fields and multiple passes run through the same scheduler; zone-less fields use the legacy whole-field path | source-verified | Pass with PTF-08 |

## Leased-field specifics

### Whole-field production works

A field created by `create_lease` is an ordinary `FieldState` in `state.fields`.
Nothing in planting, spraying, harvesting or the scheduler filters by parcel
`tenure` (`Tenure` appears in tools only in the aquaculture pond builder). The
agronomy pass walks every field. Whole-field planting and harvest therefore work
on leased acres, including the legacy unzoned paths that an acquired field uses.

### PTF-08 (Medium) — acquired fields are second-class shells

The opening field is built with `buildOpeningStripZonesForField` +
`attachRealismZonesToField` + `openingZoneSoilsForField` + `microclimateForIdentity`
and setback distances (`src/farmbench/engine/scenario.ts#buildStartingState`).
Fields created by `create_lease`, `lease_pasture`, `bid_on_land_auction` and
`buy_land` are plain objects with no `zones`, `gridRef`, `zoneSoils`,
`microclimate`, `parcelFeatures` or `distanceTo*M`.

Consequences, all source-verified:

- `src/farmbench/engine/spatial/grid-tick.ts#gridTickEnabled` is true for the run
  (the opening field has zones), but the leased field has no grid reference or
  zones, so it receives no grid truth. Zone-scoped verbs (`zoneId`/`zones[]` on
  `plant_field`, `spray_field`, `harvest_field`, `fertilise_field`,
  `irrigate_field`) and `get_zone_detail` have no zones to address on it.
- `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection` calls
  `ensureFieldWater(..., field.parcelFeatures)`; with `parcelFeatures` absent it
  can report `NO_WATER_RIGHT` even when `src/farmbench/tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates`
  succeeds, because the gate resolves the features from the catalog by
  `field.parcelId` while the observation reads only the field record.
- `src/farmbench/engine/water-operations.ts#servicePivot` also reads
  `field.parcelFeatures`; a pivot on a leased `irrigated_120` field is refused
  `NO_IRRIGATION_SYSTEM` until a persisted water right exists.
- `src/farmbench/engine/weather.ts` falls back to `fieldLocationFromId(field.id)`
  when `field.microclimate` is absent, so the leased field has a different
  microclimate basis from the opening field.

The recovery tool `set_field_setbacks` (`src/farmbench/tools/registry/water.ts`)
stamps distances and classification but not `parcelFeatures`, so it does not
repair the observation/water-operations divergence.

### Water sufficiency

For a leased irrigated parcel, `assertIrrigationOrderGates` resolves catalog
features and `checkIrrigationFeasibility` → `ensureFieldWater` lazily creates a
field-scoped right/well (`defaultRight`, `defaultWell`). A purchased right
survives without parcel features. For non-pivot parcels the enabling path is
`buy_water_right`. This part is functional.

### PTF-10 (Medium) — caller-stamped pivot uniformity

`inspect_pivot` (`src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`,
order 15.16) accepts `uniformityPct` from the caller and persists it as
`field.pivotUniformityPct`, which `src/farmbench/engine/water-rights.ts#pivotUniformityFactor`
uses in irrigation settlement. `service: true` also clears a clogged pivot to a
maintained 95 for free, while the separate `manage_water_ops` pivot service
charges 6,000 cents (`src/farmbench/engine/water-operations.ts#servicePivot`).
A caller label therefore becomes the persisted physical truth.

## Work-order binding and recovery

`src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` is
shared by the activation tool and scheduler dispatch, so a proposal that cannot
bind resources stays `proposed` with `enablingTool: activate_work_order` rather
than silently paying for an order that never runs. Paused orders carry resume
conditions and a bounded auto-cancel (21 days), and repairing a machine resumes
paused orders. These paths do not distinguish leased from owned fields.

## Trace contract

| Required field | Result | Class |
| --- | --- | --- |
| Public tool/action and exact schema | `order_input`, `plant_field`, `irrigate_field`, `harvest_field`, `activate_work_order` (generated schemas from `fallbackArgKeysFor` plus `REQUIRED_TOOL_ARGS`) | source-verified |
| Registration and availability predicate | `inputsToolEntries`, `fieldWorkToolEntries` (11/15/18), `schedulerToolEntries` (12); phase M/A/E; no state prerequisite | source-verified |
| Handler | the respective registry entries, with `assertIrrigationOrderGates` for irrigation | source-verified |
| Engine mutation | `placeInputOrder`, `createPlantingWorkOrder`, `applyPlantCompletion`, `createIrrigateWorkOrder`, `applyIrrigateCompletion`, `createHarvestWorkOrder`, `applyHarvestCompletion`, `activateWorkOrder` | source-verified |
| Scheduler/Night caller | `src/farmbench/engine/scheduler/index.ts#runScheduler`; agronomy tick `createAgronomySystem` | source-verified |
| Persisted state and invariants | `fields`, `workOrders`, `inventory`, `water`; `assertStateInvariants` after each dispatch | source-verified |
| Observation/alert | `get_field_status`, `get_work_orders`, `get_action_capacity`, `fieldDecisionProjection` | source-verified |
| Ledger/NAV settlement | work-order fuel/wear postings; harvest lots valued into inventory/NAV | source-verified |
| Exact source symbol | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`, `src/farmbench/tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates`, `src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility` | source-verified |

## Stage verdict

**Partially functional.** New leased fields enter the normal agronomy and
scheduler loop and can be planted and harvested whole-field, but they are
materialized as whole-field shells without zones, grid truth, microclimate,
parcel features or setbacks, and the pivot-inspection tool lets a caller stamp a
physical irrigation variable. No owned-land assumption blocks production.

## Proposed regression scenarios (summary)

- Positive: lease a parcel, plant and harvest a whole-field crop, and the harvest mints a graded lot.
- Positive: a leased `irrigated_120` parcel can irrigate; the observation's `nextRejectionCode` agrees with the order gate.
- Negative: a leased field with no water right and no pivot feature is refused with `NO_WATER_RIGHT` and names `buy_water_right`.
- Positive: a new leased field carries 1–6 zones, a grid reference, microclimate and parcel-derived setbacks, and a zone-scoped plant succeeds.
- Negative: `inspect_pivot uniformityPct=100` on a clogged pivot does not write 100 without a metered reading or a paid service.
