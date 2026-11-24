# Stage 3 — Work orders (v4)

## Intended behavior

`lat.md/scheduler.md` and `prompts/03-crops-only-farmer.md` §3.3 require `plant_field`/`spray_field`/`fertilise_field`/`apply_lime`/`irrigate_field`/`harvest_field` to go proposal → activate → scheduler → `WORK_ORDER_OPERATIONS` settlement, with machine/operator binding, coverage masks and no charged-but-unrun proposal.

## Current state

**Works (source-verified, runtime not re-probed).** `createPlantingWorkOrder` passes `requireRunnable:true` (`src/farmbench/tools/registry-work-order-planting.ts`) to `maybeActivateCropWorkOrder` (`src/farmbench/tools/registry-work-orders.ts`), so plant orders bind a machine/operator or queue instead of charging seed for a proposal (F-04). Non-plant helpers do the same (`registry-work-order-lime.ts`). Irrigation writes both date fields through `src/farmbench/engine/water-rights.ts#normalizeWater` (F-01 fixed). `start_work_order` rejects effectless `irrigate_run` without `effectData` (F-13). `autoResumePlan` is called from `src/farmbench/engine/scheduler/index.ts` and `resume_work_order`/`get_work_order_resume`/`set_resume_conditions` are registered (`src/farmbench/tools/registry/scheduler.ts`; N-03 fixed).

**Broken/missing.** F-14 (Medium, still-open; comparability): `src/farmbench/engine/run-config.ts#resolveLivestockDetail:157-170` still returns any valid override under `standard`, so `createRun({rulesetId:'standard', livestockDetail:'individual'})` can reach an invalid-animal invariant at tick 2. Out of the crops persona but breaks the "standard hashes unchanged" guarantee.

## Fix

Reject non-herd `livestockDetail` when `rulesetId === 'standard'` in `resolveRunConfig`, or keep `runConfig` out of hashed state deterministically.

## Verdict

Work-order plumbing is sound; the only residual is a ruleset-comparability seam.
