# Stage 2 — Acquisition and planting

## Intended behavior

`lat.md/machinery-labor#Inputs and upkeep` says seed is bought through `order_input` and arrives next morning; `lat.md/crops#Crop development` says planting opens a GDD-driven stand and `lat.md/crops#Planting timing and weather losses` bounds it by soil temperature/calendar windows; `lat.md/crops#Crop quality and rotation memory` prices tight rotations. `lat.md/scheduler#Work orders` says a crop work order only runs when bound to a machine and operator, otherwise it stays `proposed`.

## What works now

Seed-1 probe:

- `order_input {product:'seed-potato', quantity:88000}` returns `OK` with `dueDay:2`, an `input_delivery` scheduled item, a `seedLot` (germination 92%, vigor 0.92, certified) and a `specialtyIdentity` block. `order_input {product:'seed-sugar_beet', …}` works the same way.
- `plant_field {field_id:'F-001', crop:'potato', seed_units:88000, machine_id:'planter_8row', operatorId:'W-owner'}` returns an `active` work order with `effectData.kind:'plant_crop'`, cropId, seedUnits, seedUnit and a bound machine/operator — the stand is actually created and advances to `mature` by day 154.
- `lat.md/management` work-order binding is real: without `machine_id`/`operatorId` the order stays proposed; with both it activates. The prompt cheat sheet documents this (`src/farmbench/providers/prompt.ts`).
- The **cold-seedbed zero-yield trap is fixed** (v2 NEW-2). `createPlantingWorkOrder` computes `predictedSeedQuality` from `germinationFactor` and returns `COLD_SEEDBED_ZERO_YIELD` with `predictedSeedQuality`, `minGerminationTempC` and advice when a root crop would otherwise yield nothing (`src/farmbench/tools/registry-work-order-planting.ts:594-610`). This run planted day 55 at soil temp ~10.3 °C and produced a normal stand.
- **Rotation/soil gates are now enforced observably** (v2 RC5). The same function calls `diseaseIntervalInoculum` and appends a `rotation_interval_short:<crop>:<years>of<interval>y:inoculum_<x>` warning (`registry-work-order-planting.ts:617-631`); a compacted pan adds `plow_required`; stone load adds a root-specific warning. Field prep is therefore visible at booking time.

## What is broken or missing now

No acquisition/planting blocker remains. Two residual notes:

- The cold-seedbed guard is scoped to root crops (`isRootCrop`); for other crops a cold seedbed only warns. That is by design for this persona.
- Rotation violations are warnings, not refusals (`registry-work-order-planting.ts:626`); a root farmer can still plant potatoes back-to-back and pay the quality penalty. This is consistent with `lat.md/crops#Crop quality and rotation memory` (a priced quality effect, not a block).

## Exact fixes

None required. If stricter agronomy is wanted, optionally promote a severe `rotation_interval_short` to a priced `ROTATION_INTERVAL_VIOLATION` code at `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` rather than a warning — but the current warning plus quality penalty is a defensible design.
