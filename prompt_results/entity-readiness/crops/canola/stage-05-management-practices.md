# Stage 05 - Management practices (canola)

**Stage question:** Do best practices (fine warm seedbed, 5.5 lb/ac, 0.65 stand, shallow depth/down-force, 7 L/ha, hives, scouting, PHI/REI) and worst practices (cold/wet/cloddy seedbed, forced untrafficable field, miscalibrated planter/sprayer, bloom insecticide with hives, unmatched header, fast combine) change persisted state, and is blocked work recoverable?

**Evidence base:** source-only (no runtime probe).

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Partial (whole-field yes; zone path reduced) | source-verified |
| Effective | Pass (0.65 stand is applied, unlike sunflower's 0.9) | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Partial (zone path) | source-verified |
| Repeatable & economical | Pass (replant trigger exists) | source-verified |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| Planter depth optimum 0.75 in, 0.3 loss/in | `src/farmbench/engine/timing-curves.ts:768` | source-verified | present |
| Depth factor consumed at planting | `src/farmbench/engine/timing-curves.ts#planterDepthFactor`; `src/farmbench/engine/crop-completion.ts` | source-verified | live |
| No-till refuses `till`/`plow` | `src/farmbench/engine/tillage-policy.ts:74-81` | source-verified | present |
| 0.65 final-stand fraction prices realised yield | `src/farmbench/engine/crop-completion.ts:1003-1010` | source-verified | **applied** |
| 0.65 final-stand target published to the stand | `src/farmbench/engine/crop-completion.ts:1029-1032`, `1118-1123` | source-verified | applied |
| Hired hive is a capacity input | `src/farmbench/engine/bees.ts#activePollinationContractColonyIds`; `src/farmbench/engine/agronomy.ts:1338-1344` | source-verified | live |
| Bloom insecticide with foraging colonies cuts yield | `src/farmbench/engine/crop-completion-harvest.ts` (`beeHazardYieldFactor`) | source-verified | live |
| Small seed is more crusting-sensitive | `src/farmbench/engine/timing-curves.ts:481-500` (`crustingEmergenceLossFraction` by soil texture) | source-verified | present |
| Blocked work stays resumable | `src/farmbench/engine/scheduler/work-orders.ts`; `BIN_FULL` (`crop-completion-harvest.ts:445-470`) | source-verified | present |

## End-to-end trace

`plant_field` -> order planning -> machine/operator binding -> `applyCropWorkOrderCompletion` -> seedbed/depth/down-force -> `createCropStand` (target plants = 0.65 x 605,000) -> agronomy pollination/bee-hazard -> harvest losses -> lot.

## Source-verified specifics

- CAN-05/CAN-04 fixes are in current source: the 0.65 stand is applied to `yieldPopulationFactor` and published as `targetPlantsPerAcre`, so crusting has a live emergence baseline and the replant path can fire.
- Canola is not a stubble crop and is not in `MULCH_BONUS_CROPS`; a residue/mulch credit is intentionally not offered.
- A 5.5 lb/ac seed rate makes planter calibration error proportionally large, but the settlement validates the placed population against the catalog band (`seed-populations.ts:116-120`).

## Gaps

- Zoned planting/ops settle through `crop-zone-commit.ts`, which carries a narrower factor set than `applyCropWorkOrderCompletion` (CAN-01).
