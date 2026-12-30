# Yield and profit

## Scope

Does a fixed-seed 365-day year reward keeping N out of loss pathways?

## Design intent

`lat.md/crops.md#Yield and harvest` says `yieldPotential` and `harvestedYield` apply stress factors; `lat.md/nutrient-herd-detail.md#Uptake shapes` says `applyCropNutrientUptake` feeds Liebig sufficiency and burn factors; `lat.md/tool-catalog.md` exposes `get_nitrogen_guidance`, `fertilise_field`, `harvest_field` and market sale tools. The persona expects the nitrogen-loss flux to be the whole edge: watch soil N and rainfall, time applications around wet-spring retention, reconcile applied N against losses, and profit.

## What works

- N availability is a real yield channel on the field path: `applyCropNutrientUptake` computes `nitrogenStressFactor((uptake + fixation) / potential)` → `nutrientQuality` → `advanceFieldCrop` → `cumulativeQuality` → `yieldPotential`/`harvestedYield`.
- `splitNitrogenEfficacy` and `nitrogenRetentionForApplication` price application timing at the work-order boundary (single pre-plant pass 0.67, genuine two-stage split 1.0, fall retention 0.875 at zero caller rain).
- The relaunched `applyFertilizerWorkOrder` settles soil N, consumes inventory and posts the ledger when the work order is properly bound (probe P4 with a configured spreader).
- `get_fertilizer_applications`, `get_nitrogen_balance`, `get_nutrient_status` and `get_corn_mrtn_n_rate_band` give the agent the inputs for a fertiliser decision.

## What is broken or missing for an AI agent

1. **The loss pathway rewards nothing because it barely happens.** On seed 1 (the `--seed 1` persona year, neutral regime) mineralisation is 691 kg/ha, denitrification is 0 and leaching is 2.1 kg/ha; across six seeds denitrification peaks at 0.07 kg/ha and leaching at 8.8 (11.3 with tile) in the wettest year (seed 3, 1,226 mm). The only "keep N out of loss" lever the agent can actually see is the application-time split-N multiplier (0.67 vs 1.0), not weather timing.
2. **Zoned crops get no N-sufficiency yield channel.** In `agronomy.ts` the zoned quality path sets `nutrientQuality: phQualityFactor(zoneSoil.ph)` only — no N/P/K sufficiency — while the field-level path uses `cropNutrients.nutrientQuality`. On the default zoned fields, applied N (which lands only in `zoneSoils`, probe P4) therefore cannot lift zoned yield through nitrogen.
3. **Fertiliser is hard to apply on the default farm.** No starting machine has the `fertilize` capability; `bindRunnableCropWorkOrder` has implement+power pairing for `harvest` and `spray` but not `fertilize`, so `fertilise_field` returns `QUEUED` (machineId null, pausedReason `phase_capacity`), and `activate_work_order` returns `OK {alreadyScheduled:true}` without binding. The only path that works is first `buy_machine` a spreader and then `configure_machine` it onto a tractor (probe P4). Also `fertilise_field` with `machineId` + `attachmentId` is refused with `NO_CAPABLE_EQUIPMENT` because `activateCropWorkOrderCore` does not forward the attachment.
4. **Inventory/shape bugs erode the bottom line** (see N04-10): a completed 100 lb/ac × 40 ac pass consumes 200 lb instead of 4,000 lb, so the economics of fertiliser is wrong by ~20×.
5. **No fixed-seed profit evidence was produced in this pass.** A full dispatcher year is slow; the committed `docs/reference/scripted-year-baseline.json` for the scripted driver shows 0 harvested lots and negative profit on seeds 1–3. This audit did not reproduce a profitable 365-day nitrogen-loss year.
6. **Machine/scheduler UX:** a queued order from a failed auto-bind is a dead end (status `queued` makes `activate_work_order` return `alreadyScheduled`), so an agent that follows the `enablingTool` hint literally cannot recover.

## Exact fixes

- `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder`: add a `fertilize` pairing branch (mirror the `spray` branch) that binds a tractor power unit + a `fertilize`-capable attachment (spreader) and an operator; otherwise queue with a truthful `pausedReason: 'no_capable_equipment'` and `enablingTool: 'buy_machine'`.
- `src/farmbench/tools/registry-work-orders.ts#activateCropWorkOrderCore`: forward `attachmentId`/`implementId` to `activateOperationWorkOrder` (currently the call at ~2907 drops it, so a caller can never activate a mounted spreader explicitly).
- `src/farmbench/tools/registry-work-order-activation.ts`: do not treat a `queued` order with `machineId === null` as `alreadyScheduled`; re-run `bindRunnableCropWorkOrder` / allow a machine+attachment bind.
- `src/farmbench/engine/agronomy.ts` (zoned quality block ~2340): feed zone N/P/K sufficiency into the zone `nutrientQuality` the same way `cropNutrients` does, so zone-applied N raises zoned yield.
- Recalibrate the soil/weather so wet-spring loss is a real fraction of the budget in the default seed (see N04-02/N04-03 fixes), then re-run `runAllLensCounterfactuals`/the scripted year to confirm the careful arm prices above the control arm.
- Add a profitable-year regression: a fixed-seed 365-day run with split-N timing must beat a single pre-plant pass by more than the cost difference.

## Evidence

- `runtime-probed` P3, P4 (see [verification.md](verification.md)).
- `source-verified`: `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`, `src/farmbench/engine/agronomy.ts`, `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder`, `src/farmbench/tools/registry-work-orders.ts` (`activateCropWorkOrderCore`).
- `unverified`: full 365-day dispatcher profit run.
