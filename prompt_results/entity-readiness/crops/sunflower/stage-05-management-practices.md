# Stage 05 - Management practices (sunflower)

**Stage question:** Do best practices (warm seedbed, 22,000 seeds/ac, 0.9 stand, depth/down-force, 143 L/ha, hives, scouting, PHI/REI, residue plan) and worst practices (cold/wet seedbed, forced untrafficable field, miscalibrated planter/sprayer, bloom insecticide with hives, unmatched header) change persisted state, and is blocked work recoverable?

**Evidence base:** source-only (no runtime probe).

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Partial (whole-field yes; zone path reduced) | source-verified |
| Effective | Partial (most interventions persist; 0.9 stand does not price yield) | source-verified |
| Observable & recoverable | Pass (specific rejection codes, resumable orders) | source-verified |
| Settled & durable | Partial (zone path) | source-verified |
| Repeatable & economical | Partial (no sunflower replant trigger) | source-verified |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| Planter depth optimum 1.75 in, 0.22 loss/in | `src/farmbench/engine/timing-curves.ts:767` | source-verified | present |
| Depth factor consumed at planting | `src/farmbench/engine/timing-curves.ts#planterDepthFactor`; `src/farmbench/engine/crop-completion.ts` seedbed/setup factors | source-verified | live |
| No-till refuses `till`/`plow` | `src/farmbench/engine/tillage-policy.ts:74-81` | source-verified | present |
| Mulch/no-till residue credit includes sunflower | `src/farmbench/engine/timing-curves.ts:1146`; `src/farmbench/engine/crop-completion.ts:977-997` | source-verified | live |
| 0.9 final-stand fraction prices realised yield | `src/farmbench/engine/crop-completion.ts:1006-1010` applies it only when `crop.id === 'canola'` | source-verified | **NOT applied to sunflower** |
| Hired hive is a capacity input | `src/farmbench/engine/bees.ts#activePollinationContractColonyIds`; `src/farmbench/engine/agronomy.ts:1338-1344` | source-verified | live |
| Bloom insecticide with foraging colonies cuts yield | `src/farmbench/engine/crop-completion-harvest.ts` (`beeHazardYieldFactor`) | source-verified | live |
| Blocked work stays resumable | `src/farmbench/engine/scheduler/work-orders.ts`; `BIN_FULL` returns the order to the queue (`crop-completion-harvest.ts:445-470`) | source-verified | present |

## End-to-end trace

`plant_field` -> order planning (`registry-work-order-planting.ts`) -> machine/operator binding (`scheduler/*`) -> `applyCropWorkOrderCompletion` -> seedbed/depth/down-force factors -> `createCropStand` -> agronomy pollination and bee-hazard -> harvest losses -> persisted lot.

## Source-verified specifics

- `planterDepthFactor` and the seedbed factor are real multipliers in the planting settlement, so an out-of-calibration depth or a wet seedbed lowers realised yield.
- `populationFactor` at planting is the ratio of seed actually placed to the catalog target; planting exactly 22,000 seeds/ac gives 1. The catalog's 0.9 `typical_final_stand_fraction` then does **not** enter `yieldPopulationFactor` for sunflower (only canola is special-cased), so sunflower's realised ceiling is ~11% higher than its published stand assumption.
- The no-till refusal is a policy (`tillageOperationsRefused`) rather than a silent accept.

## Gaps

- SUF-03: sunflower's 0.9 final stand is advisory only.
- SUF-04: no `REPLANT_TRIGGERS.sunflower`, so a crust-killed sunflower stand has no population-based replant path (canola does, `timing-curves.ts:558`).
- Zoned planting/ops settle through `crop-zone-commit.ts`, which carries a narrower set of these factors than `applyCropWorkOrderCompletion`.
