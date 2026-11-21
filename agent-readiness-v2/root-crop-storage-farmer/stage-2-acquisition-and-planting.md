# Stage 2 — Acquisition and planting

**Question:** can the agent buy potato/sugar-beet seed and plant it, with rotation spacing, soil preparation and seedbed temperature actually visible and consequential?

## Design intent

`lat.md/crops.md#Crop development` says planting opens a stand and `applyCropWorkOrderCompletion` settles plant orders. `lat.md/crops.md#Crop quality and rotation memory` prices tight rotations. `lat.md/crops.md#Tillage strategy and field plans` covers till passes and residue. `lat.md/machinery-labor.md#Inputs and upkeep` covers `order_input`. `lat.md/scheduler.md#Work orders` makes work orders the single mutation path.

## What works now (verified, seed 1)

- Catalog seed products and rates exist: `seed-potato` at 2,200 lb/ac (`crops/potato.json`) and `seed-sugar_beet` at 55,000 seeds/ac (`crops/sugar_beet.json`).
- `order_input` and `plant_field` are registered and mutate via real work orders. Passing `machine_id` + `operatorId` binds them (Wave-B capacity fix; `lat.md/scheduler.md#Crew capacity caveat`).
- The frost gate works: potato/beet are frost-tender and `FROST_RISK` needs `frostOverride: true`; our probe used the override successfully.
- Rotation memory and the plough flag are **numerically real**: `refinedRotationQualityFactor` (`crop-quality.ts:270-303`), `rotationPathogenPressure` (`:500-522`) and the 0.85× unploughed penalty (`crop-completion.ts:462-463`).
- Probe result: a day-55 potato planting on 40 acres produced a stand with `yieldPotentialPerAcre = 393.9 cwt/ac` and a 5,563 cwt harvest.

## What is still broken or missing

1. **Cold-seedbed planting is a silent yield wipeout (NEW-2, High).** Planting on day 25 (inside the catalog window) books `OK` with only a `cold_seedbed` warning. `germinationFactor` returns exactly 0 when soil temperature is below the crop minimum (`src/farmbench/engine/varieties.ts:157`); `seedQuality` is clamped from that value (`src/farmbench/engine/crop-completion.ts:421-432`), so `yieldPotentialPerAcre` becomes 0 (`:464-472`). The harvest then mints `L-WO-002:potato:0cwt` (`harvest.ts:344`), which is pruned the next day. Probe contrasts: day-25 planting → zero lot; day-55 planting → 5,563 cwt and a +6.6M¢ sale. The agent gets no feedback at planting or settlement that the stand was worthless.
2. **Rotation interval remains unenforced and unobservable (RC5).** `ROTATION_INTERVAL_YEARS = {potato:3, sugar_beet:3}` exists (`crop-quality.ts:458-474`) and `diseaseIntervalInoculum` (`:549-566`) is defined, but grep finds **zero production callers** (tests only). Planting into last year's potato ground returns `OK` with only a silent quality haircut; no `ROTATION*` result code exists.
3. **Seed inventory is still optional.** `createPlantingWorkOrder` falls back to a provisional 10%-of-gross expense when no seed lot exists (`registry-work-order-planting.ts:295+`), so `order_input` can be skipped entirely. Our viable probe never ordered seed and still harvested.
4. **Root-specific soil preparation is generic.** Till/hill/seedbed quality is folded into `plantingSeedbedFactor` and generic warnings; there is no potato-hilling or beet-seedbed tool or observable score.

## Exact fixes

- In `createPlantingWorkOrder` (`registry-work-order-planting.ts`), turn a below-minimum soil temperature into a hard `COLD_SEEDBED_ZERO_YIELD` rejection (with an `earliestPlantDay` hint) instead of a warning, or expose the predicted `seedQuality`/`yieldPotential` in the `OK` result so the agent can see that the stand is worthless.
- In `harvestToInventory` (`harvest.ts#harvestToInventory`), do not mint a lot when `quantity === 0`; return `null` (or skip the append at `crop-completion.ts:1049`) and emit a `ZERO_HARVEST` notice explaining the cause.
- Call `diseaseIntervalInoculum({history: field.fieldHistory, cropId, currentYearIndex})` in `createPlantingWorkOrder` and surface `yearsSince`/`interval` in a visible `rotation_interval_short` warning or a new `ROTATION_INTERVAL_VIOLATION` code.
- Require a delivered seed lot (or an explicit `provisionalSeed: true` acknowledgement) before a plant order executes for root crops.

## Verdict

**Mechanically works, economically treacherous.** Planting, frost and capacity binding are real, but the seedbed-temperature trap can erase the entire enterprise invisibly, and rotation spacing is still an unplayable "edge".
