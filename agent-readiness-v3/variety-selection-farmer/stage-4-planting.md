# Stage 4 — Planting

## Intended behavior

`lat.md/crops#Crop development` says `createCropStand` opens a stand and `yieldPotential` applies stress factors; `lat.md/crop-operations#Operation handlers` says work-order completion handlers settle plant operations into crop state. `lat.md/scheduler#Work orders` says agents create orders and the capacity-bounded scheduler runs them. The persona plants matched genetics into real stands with class-scaled yield potential.

## What works now

- `plant_field` is live and reachable (`src/farmbench/tools/registry/field-work.ts:140-168` → `src/farmbench/tools/registry-work-order-planting.ts`). With `machine_id` and `operator: 'W-owner'` it returns an `active` work order; probe `WO-001` carried `operation: 'plant'`, `status: 'active'`, and `effectData: { kind: 'plant_crop', cropId: 'corn', seedUnits, seedUnit: 'seeds/ac', populationFactor, varietyId: 'corn-105rm', varietyYieldFactor: 1, varietyGddTarget: 1400 }` (built at `src/farmbench/tools/registry-work-order-planting.ts:383-398`).
- Variety id validation is real against both vocabularies: unknown ids return `UNKNOWN_VARIETY` with the concatenated engine+catalog `available` list (`:160-191`).
- Real seed inventory is consumed when the purchased SKU matches: `varietyIdFromSeedProductId` reads `seed-corn::corn-105rm` and the matching lot's value is debited (`:303-353`).
- Settlement is functional, not a no-op. After 10 days the probe stand contained `cropId`, `gddTarget 1400`, `plantingDay 1`, `soilClassMultiplier 0.85`, `seedQuality 0.5438`, `plantingFitness 0.756`, `yieldPotentialPerAcre 76.878`, a 6-slot `sensitivities` vector, `stage: 'emergence'`, cumulative quality and biological yield (`src/farmbench/engine/crop-completion.ts:405-554`).
- Variety differentiation is real: same field/rate/date yielded 83.72 (`corn-95rm`), 76.88 (`corn-105rm`), 0 (`corn-115rm`); the sensitivity vector's water and pest slots moved with engine-variety traits (`src/farmbench/engine/crop-completion.ts:538-547`).

## What is broken / missing now

1. **V-05 (High, carried from stage 2): catalog SKUs lose their identity at settlement.** `effectData.varietyYieldFactor` and `varietyGddTarget` are set for catalog ids (`:390-397`), but the trait lookup at `src/farmbench/engine/crop-completion.ts:453` misses them, so cold tolerance and drought/disease resistance are dropped. Consequence on seed 1: catalog `corn_early_95rm` and `corn_full_110rm` settled `seedQuality 0`, `yieldPotentialPerAcre 0`, while engine `corn-95rm` survived — buying the "early" catalog SKU is lethal where the engine early SKU is fine.
2. **V-08 (Medium): under-seeding silently destroys the stand.** `populationFactor` is computed from the raw `seed_units` argument (`src/farmbench/tools/registry-work-order-planting.ts:303-304`) with no publication of the 33,500 seeds/ac corn rate (stage 3). A 200-seed order on 40 acres settled `populationFactor 0.000149`, `yieldPotentialPerAcre 0.0115` — a valid `OK` result for a near-zero crop.
3. **V-06 (High, carried from stage 5): no refuge gate at planting.** The shortfall notice's promised block is absent in this tool; `grep -i refuge` across the planting tool and crop-completion returns nothing.
4. **V-11 (Medium, carried from stage 6): stone load is only a pre-plant warning.** `plant_field` emits `stone_load:N:pick_before_lifting` as a non-blocking warning (`src/farmbench/tools/registry-work-order-planting.ts:634-637`); there is no establishment damage effect for row crops.

## Exact fixes

- Unify the settlement trait lookup so catalog SKUs reach `coldTolerance`, `droughtTolerance`, and `diseaseResistance` (fix at `src/farmbench/engine/crop-completion.ts:450-455` and the `varietyEffect` builder at `src/farmbench/tools/registry-work-order-planting.ts:383-398`), with a regression test asserting catalog early SKU vs engine early SKU settle the same cold-seedbed seed quality.
- Publish recommended `seed_units` in `get_crop_guide` and reject or warn on population factor below a published band in `createPlantingWorkOrder`.
- Add a refuge gate keyed on the order's `specialtyIdentity.refugeAcres/refugeTotalAcres` at order activation and at `plant_field` (fix for V-06).
- Wire `stoneDamageProbability` into establishment (a seeded emergence-loss roll for stone-sensitive ground) and expose `stoneLoad` in `get_field_status` (fix for V-11).
