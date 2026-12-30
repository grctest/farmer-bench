# Product-to-nutrient conversion

## Scope

Fertilizer products convert into real nutrient units added to the soil.

## Design intent

`lat.md/crops.md#Nutrients and fertilizer` says `fertilizerNutrientApplication` converts product rates into N/P/K, `isFertilizerProductId` validates products, and `applyNutrients` mutates soil. `lat.md/nutrient-herd-detail.md#Timing and retention` says `nitrogenRetentionForApplication` multiplies fall, split and urea-incorporation factors; `lat.md/precision-agronomy.md#Variable rate` says exact lime entries route to priced spreader-gated work orders. `lat.md/tool-domains.md#Work-order tools` says a proposal activates through `activate_work_order`.

## What works

- **Conversion is real and two-step:** `fertilizerNutrientApplication('fertilizer-n', 100, 1, 1)` returns `{nitrogenKgHa:112.085}` (1 lb/ac = 1.12085 kg/ha). P₂O₅ → elemental P uses 0.4364 and K₂O → K uses 0.8302 (`src/farmbench/engine/soil.ts#p2o5KgHaToElementalPKgHa`, `#k2oKgHaToElementalKKgHa`). Runtime probe P2/P2f.
- **The order commits nutrients to real soil state.** Seed 1, 40 ac, `fertilise_field {productId:'fertilizer-n', rate_lb_ac:100, acres:40}` completed in 2 phases; both `zoneSoils` Z-01 and Z-02 moved from N 95 → 170.097 kg/ha (+75.10 = 112.085 × 0.67 split-N factor). `get_fertilizer_applications` records `{quantityLb:4000, day:2, phase:'afternoon'}`. Runtime probe P2e.
- **Inventory is consumed and the ledger debits `fertilizer` / credits `inventory`** (`applyFertilizerWorkOrder`, `applyFertilizerToZones` → `consumeFertilizer`). Source-verified.
- **Split-N retention is wired on both paths** (`nitrogenRetentionEfficacyForOrder` in `src/farmbench/engine/crop-operations.ts`, shared by the whole-field and zone commit; `nitrogenRetentionForApplication` in `src/farmbench/engine/fertilizer.ts`).

## What is broken or missing for an AI agent

1. **The zoned (default) commit never writes `field.soil`.** After the completed pass `field.soil.nitrogenKgHa` was 102.06 (only the +2.7/day mineralisation drift), while `zoneSoils` held 170.10. Every read tool reads `field.soil`, so `get_nutrient_status`, `get_field_status` and `get_observation` report the unfertilised field. This is the head-line wiring break (finding F02).
2. **A single pre-plant N pass silently loses 33 %.** `splitNitrogenEfficacy(['pre_plant'])` returns 0.67, and the fertilise result does not report the retention factor or effective kg/ha; the 100 lb/ac order delivered 75.10 kg/ha, not 112.09. The tool description hints at "two distinct staged N passes secure the full rate", but the agent must infer the size of the hit.
3. **Zoned N never acidifies.** `acidificationPhDelta` is only called in `applyFertilizerWorkOrder` (`src/farmbench/engine/crop-operations.ts:589`), which the scheduler skips when `deGated && deZoned` (`src/farmbench/engine/scheduler/index.ts:2670-2700`). `applyFertilizerToZones` has no pH term. So the pH-drift half of the physiology loop is dead on the default farm (finding F05).
4. **The order flow has three undocumented prerequisites.**
   - The starting fleet owns **no** spreader: `lime_capable_spreader` must be bought (`buy_machine` used = 1,260,000¢, condition 58).
   - The fleet starts winter-laid-up and `isFreezingSeason` re-lays up every idle machine each Night while `day ≤ 45 || day ≥ 330` (`src/farmbench/engine/machinery.ts#isFreezingSeason`); `unlay_machine` must be run on the tractor and the spreader.
   - A tractor-mounted spreader is not auto-paired: `bindRunnableCropWorkOrder` has special-case pairing for `harvest` and `spray` only (`src/farmbench/tools/registry-work-order-zones.ts:329-478`), so the agent must `configure_machine {machineId:'row_crop_tractor_150', attachmentId:'M-1', operation:'fertilize'}` first.
5. **Queued fertilise orders are dead-ended in the API.** With the fleet laid up, `fertilise_field` returns `QUEUED` with `pausedReason:'phase_capacity'` and `enablingTool:'activate_work_order'`, but `activate_work_order {workOrderId, machineId, operatorId}` returns `OK {alreadyScheduled:true}` without binding (`activateOperationWorkOrder`'s `argRefusals` treats `queued` as already scheduled). The order only binds on a later scheduler tick once a configured, unlaid machine is free — and re-pauses `MACHINE_LAID_UP` in the freezing season if it does not finish in one day. Runtime probes P2c/P2d/P5.
6. **`order_input` surprises with `PARTIAL_FILL`.** Seed 1 `order_input {fertilizer-n, 5000}` returns `PARTIAL_FILL` with `fulfilledQuantity:4500` (supplier availability); 3,000 lb P₂O₅ → 2,712. Sizing the order to the exact rate then fails `fertilise_field` with `INSUFFICIENT_INVENTORY` (requested 4,800 vs available 4,500). Runtime probe P2/P2b.
7. **`fertilise_field`'s schema demands `rate_lb_ac` or `rateLbPerAc`** — the natural `rateLbPerAcre` key is accepted in the key table but rejected by dispatch `anyOf` (`VALIDATION_ERROR: must have required property 'rate_lb_ac'`). Intra-tool alias inconsistency; minor since the description names `rate_lb_ac`.

## Exact fixes

- `src/farmbench/engine/spatial-nutrients-spray-health.ts#applyFertilizerToZones`: apply `acidificationPhDelta(effectiveRate)` to the zone soil pH on nitrogen products, matching `applyFertilizerWorkOrder`.
- `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder`: add a `fertilize` branch mirroring the `spray` branch — find a tractor (`mount:'tractor'`, `capabilities.includes('fertilize')`) and pair it with a power unit whose catalog `power_hp ≥ required_power_hp`, passing `attachmentId`.
- `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`: only short-circuit `alreadyScheduled` when the order already has a `machineId` and `operatorId`; if it is `queued` with null bindings, bind the supplied machine/operator instead of returning a no-op OK.
- `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder`: return the *true* queue reason when the cause is `no_ready_machine` (laid up / not configured) and surface the enabling tool (`unlay_machine`, `configure_machine`, `buy_machine`) instead of `phase_capacity`; include `effectiveNutrientKgHa` and `retentionFactors` in the result data.
- `src/farmbench/engine/crop-operations.ts#applyFertilizerWorkOrder` (whole-field) and the zone commit: expose the applied `nitrogenKgHa`/`phosphorusKgHa`/`potassiumKgHa` in the completion record (`get_fertilizer_applications`).
- `src/farmbench/tools/registry/field-work.ts#fertilise_field`: add `rateLbPerAcre` to the required-alternative pair in `REQUIRED_TOOL_ARGS` / the schema `anyOf`.
- `src/farmbench/tools/registry/inputs.ts#order_input`: when `code === 'PARTIAL_FILL'`, add `enablingTool: 'order_input'` and `shortfallQuantity` so an agent can top up without re-parsing the diff.

## Evidence

- Runtime probes P2 (order + buy), P2b (unlay/configure), P2c/P2d (queue dead-end), P2e (successful zoned commit), P2f (conversion & split factor); see [verification.md](verification.md).
- Source-verified: `fertilizerNutrientApplication`, `applyFertilizerWorkOrder`, `applyFertilizerToZones`, `nitrogenRetentionEfficacyForOrder`, `isFreezingSeason`, `bindRunnableCropWorkOrder`.
