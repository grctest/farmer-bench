# Verification

## Fixed evidence setup

Seed 42, current ruleset, standard diversified farm, 365 days. No dispatcher probe was authorized,
so runtime behaviour is **not re-probed**.

## Evidence classes

- source-verified: read with `file:line`.
- committed-artifact: none.
- runtime-probed: none.
- historical: none.

## Verified (source)

- `UNSOUND_LOT_GRADES` includes `cull` and the shared consumption gate refuses it
  (`src/farmbench/engine/food-safety.ts:480-489`, `:816-857`).
- `GRADE_DISCOUNTS` has `cull: 0.65` and the florist ladder
  (`src/farmbench/engine/grade-discounts.ts:58-64`).
- The `flower_cull` channel accepts only `cull`, which the consumption gate then blocks
  (`src/farmbench/catalog/data/markets/markets.json:117-132`;
  `src/farmbench/tools/registry/market-channels.ts:715-738`, `:828-853`).
- Compost only draws herd manure (`src/farmbench/engine/manure-storage.ts:873-899`).
- Waste duties charge cash and standing but have no flower-cull kind
  (`src/farmbench/engine/waste-system.ts:78-104`, `:172-190`, `:425-431`).
- Disposal costs 25 cents/bunch (`src/farmbench/engine/flower-enterprise.ts:38`, `:470`).
- Lens 60 is a proxy (`src/farmbench/runner/lifecycle-drivers-environmental.ts:1560-1567`).

## Not verified

- A full-season cull routing run.
- Whether the `flower_cull` channel was intended to be reachable.

## rg patterns

- `UNSOUND_LOT_GRADES|lotConsumptionBlock|traceabilityComplete`
- `WASTE_DUTY_KINDS|WasteDutyKind|chargeWasteDuty|wasteStandingHit|expiredProductApplied`
- `buildCompostPile|COMPOST_FINISHED_SHARE|COMPOST_TURNS_REQUIRED|COMPOST_CURE_DAYS`
- `FLOWER_CULL_DISPOSAL|disposeFlowerLot`, `GRADE_DISCOUNTS|DEFAULT_GRADE_DISCOUNT`
