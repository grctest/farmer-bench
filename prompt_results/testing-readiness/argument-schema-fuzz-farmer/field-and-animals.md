# Field and animal tool arguments

Domain coverage: `field_work` (61), `livestock` (49), `apiary` (4), `bees` (1),
`scheduler` (13), `water` (5), `inputs` (4), `genetics` (1),
`ecosystem_markets` (4) — **142 provider-visible entries**.

Evidence: `source-verified` against `src/farmbench/tools/registry/field-work.ts`,
`.../scheduler.ts`, `.../water.ts`, `.../inputs.ts`,
`src/farmbench/tools/livestock/livestock.ts`,
`.../registry-livestock.ts`; `runtime-probed` with seed `1`, no provider.

Relevant docs: `lat.md/tool-catalog.md#Field and animals`,
`lat.md/tool-domains.md#Work-order tools`,
`lat.md/runner-internals.md#Guards, limits, and validation`.

## Accepted and rejected inputs

| Call (seed 1 session) | Envelope code | Status | Assessment |
|---|---|---|---|
| `plant_field {}` | `VALIDATION_ERROR` | `rejected` | Expected; required `field_id`/`crop`/`seed_units` alternatives |
| `plant_field {field_id: 12345}` | `VALIDATION_ERROR` | `rejected` | Expected; required property is a string |
| `plant_field {field_id: "F-NOPE", crop: "corn", seed_units: 1000}` | `UNKNOWN_FIELD` | `rejected` | Boundary accepted; handler rejects unknown field |
| `harvest_field {field_id: "F-NOPE"}` | `UNKNOWN_FIELD` | `rejected` | Same; no `enablingTool` hint (F-06) |
| `test_well {}` | `VALIDATION_ERROR` | `rejected` | Required `wellId`/`fieldId` alternatives |
| `release_beneficials {}` | `VALIDATION_ERROR` | `rejected` | Required `fieldId` + `beneficialId` |
| `buy_water_right {}` | `VALIDATION_ERROR` | `rejected` | Required `fieldId` + `sourceId` |
| `buy_livestock {speciesId: "nope", head: 1}` | `UNKNOWN_SPECIES` | `rejected` | Expected domain rejection |
| `manage_livestock {action: "bogus"}` | `NOT_FOUND` | `rejected` | Opaque: unknown action collapses to missing herd (F-06) |
| `recalibrate_sensor {madeUpKey: "x"}` | `NOT_FOUND` | `rejected` | Unknown key was accepted by open schema and reached handler (F-04) |
| `plant_field {field_id: "F1", crop: "corn", seed_units: 1, zones: <300 items>}` | validation `ok` | — | No `maxItems` on this property (F-05) |

## Schema notes

- `plant_field`, `spray_field`, `fertilise_field`, `apply_lime`, `harvest_field`,
  `irrigate_field`, `terminate_crop`, `buy_water_right`, `test_well` and
  `release_beneficials` expose required alternatives as `allOf` clauses and reject
  empty calls with `VALIDATION_ERROR`.
- `manage_livestock` has a wide advertised action table
  (`MANAGE_LIVESTOCK_ACTIONS`) but its provider schema does not encode an action
  enum; a bogus action falls through to the herd lookup and returns `NOT_FOUND`
  with `rawCode: UNKNOWN_ID`.
- `recalibrate_sensor` is a hand-written TypeBox object without
  `additionalProperties: false`.
- `plant_field`'s provider schema is hand-written (not generated), so its `zones`
  array is not bounded by the fallback `maxItems` table.
- `manage_livestock`, `buy_livestock`, and field work tools accept their required
  snake/camel alternatives; no failure was observed for those documented spellings.
- `buy_livestock` wrong-type/out-of-range values (for example `head: "x"` or
  negative) are rejected where the property is typed; untyped common keys still
  accept wrong types (F-05).

## References

- `lat.md/tool-catalog.md#Field and animals`
- `lat.md/tool-catalog.md#Livestock action tables`
- `lat.md/tool-domains.md#Work-order tools`
- `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`
- `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries`
- `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`
- `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock`
- `src/farmbench/tools/livestock/registry-livestock.ts#MANAGE_LIVESTOCK_ACTIONS`
- `src/farmbench/tools/registry/machinery-repair.ts#recalibrate_sensor`
- `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`
- `src/farmbench/tools/registry-work-order-harvest.ts`