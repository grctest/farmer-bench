# Stage 5 — Replant execution

**Question**: can the agent actually replant a crust-thinned stand, with second seed and labor cost, through public tools?

## What works (source-verified)

- `tools/registry-work-order-planting.ts:592-628`: on a **failed** stand, a `plant` call without `replant: true` returns `REPLANT_REQUIRED` with `replantEconomics()` (remaining GDD, surviving fraction, yield fraction 0.75, second seed cost from `provisionalCropSeedCostCents`). With `replant: true`, the work order carries `replant` (line 1058).
- `tools/registry/scheduler.ts:845-889` can generate a replant work order when `replantFeasibleForDay(...)` holds.
- Engine settlement honors the trigger: `engine/crop-completion.ts:711-712` allows a plant order when `replant === true` and the stand is `failed` **or** `replantRecommended === true`. A fresh stand is created with its own planting-day/window effects (`phenology.ts`).
- Trafficability gating exists (`FIELD_NOT_TRAFFICABLE` at planting.ts:666/1363, harvest.ts:148/587), so a saturated post-rain field genuinely delays the second pass.

## What is broken (source-verified)

**Field-level tool blocks the exact stand the engine is prepared to replant.** `registry-work-order-planting.ts:596-603`:

```
const failedStand = field.cropStand?.stage === 'failed';
if (field.cropStand !== undefined && !failedStand) return { code: 'FIELD_OCCUPIED', ... };
```

Crusting reduces emerged plants and sets `replantRecommended` but does **not** set `stage: 'failed'` (failed stage comes from `agronomy.ts:1417-1427` heat/disease paths and `crop-zones.ts:575-590` helpers). Therefore a crust-thinned stand with `replantRecommended === true` is rejected by the field-level `plant` tool with `FIELD_OCCUPIED` regardless of `replant: true`, while `crop-completion.ts` would accept it.

The **zone-level** plant path (`registry-work-order-planting.ts:1358,1525`) has no `FIELD_OCCUPIED` check and forwards `replant: true` unconditionally — so the action is reachable only through zone tooling, and that path also lacks the failed/recommended precondition. This is an inconsistent public contract: the documented field path dead-ends for crust, the zone path is permissive.

## Fix

Change line 596 to `const failedStand = field.cropStand?.stage === 'failed' || field.cropStand?.replantRecommended === true;` so the field-level tool matches `crop-completion.ts#applyPlantWorkOrder`. Keep the `REPLANT_REQUIRED` economics branch for both cases, and add the same precondition to the zone-level path so a healthy stand cannot be overwritten. Add a tool-level test that plants a crust-thinned stand with `replant: true` and asserts a work order is created.
