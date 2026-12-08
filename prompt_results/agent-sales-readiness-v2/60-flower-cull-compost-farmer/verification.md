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

## Enhancement pass

### Re-verified against current source

- Unsound-grade and shared consumption gates (`src/farmbench/engine/food-safety.ts:480-489`,
  `:547-582`, `:816-923`) and the refusal/disposal authorities (`:590`, `:635-699`).
- Grade discount table (`src/farmbench/engine/grade-discounts.ts:40-73`): `cull: 0.65` and the
  florist ladder are present; `DEFAULT_GRADE_DISCOUNT` is 0.05.
- `sell_direct` grade acceptance and consumption-gate ordering
  (`src/farmbench/tools/registry/market-channels.ts:600-853`).
- Compost feedstock gate and mass accounting (`src/farmbench/engine/manure-storage.ts:104`,
  `:856-924`).
- Waste duty kinds, costs and posting (`src/farmbench/engine/waste-system.ts:78-122`, `:157-190`,
  `:425-434`).
- Flower disposal cost and posting (`src/farmbench/engine/flower-enterprise.ts:38`, `:470-527`).
- Cull-count readout (`src/farmbench/engine/flower-enterprise.ts:582-699`;
  `src/farmbench/engine/observe.ts:3231-3238`;
  `src/farmbench/tools/registry/diversification.ts:575-595`) - F60-05 narrowed.
- Donation gate and transfer id (`src/farmbench/engine/community.ts:253-345`, `:294`).

### Could not be re-verified

- A full-season cull routing run: no probe authorized (seed 42, current ruleset, standard
  diversified farm, 365 days if run).
- Whether the `flower_cull` channel was intended to be reachable.

### Queries used

- `UNSOUND_LOT_GRADES|lotConsumptionBlock|sharedOutletLotBlock|refusedLotDisposal`
- `WASTE_DUTY_KINDS|WasteDutyKind|dead_stock`
- `buildCompostPile|COMPOST_FINISHED_SHARE|herdManureKg`
- `FLOWER_CULL_DISPOSAL|disposeFlowerLot|cullSharePct|cullBunches|flowerEnterpriseObservation`
- `GRADE_DISCOUNTS|DEFAULT_GRADE_DISCOUNT`

### Evidence-class summary

- source-verified: all 6 original findings, NEW-01 and NEW-02.
- committed-artifact: lens 60 is a committed priced proxy
  (`lifecycle-drivers-environmental.ts:1560-1567`).
- runtime-probed: none.
- historical: none.

### Dispositions

5 confirmed, 1 corrected (F60-05), 0 invalidated, 2 new (NEW-01, NEW-02).
