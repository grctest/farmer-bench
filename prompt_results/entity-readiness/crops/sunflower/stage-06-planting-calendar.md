# Stage 06 - Planting calendar (sunflower)

**Stage question:** Are the May 1 - Jun 15 window, the May 10-30 optimum, the day-165 final planting, the planting-date yield factor, the soil-temperature gate and the final-planting coverage all live, and can a replant produce a new stand?

**Evidence base:** source-only (no runtime probe).

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass (window/slope/gate/void) | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Partial (replant unreachable for sunflower) | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| Catalog window May 1 - Jun 15, optimum May 10-30 | `src/farmbench/catalog/data/crops/sunflower.json:11-31` | source-verified | present |
| Planting slope optimalDay 140, 8 C min soil temp | `src/farmbench/engine/timing-curves.ts:79-84` | source-verified | present |
| `plantingDateYieldFactor` / `calibratedPlantingYieldFactor` | `src/farmbench/engine/timing-curves.ts:173`, `:433` | source-verified | live at settlement |
| `soilTemperatureGate` | `src/farmbench/engine/timing-curves.ts:212` | source-verified | live |
| Final planting day 165 | `src/farmbench/engine/timing-curves.ts:961`; RMA profile `src/farmbench/engine/calibrated-finance.ts:189` | source-verified | consistent |
| `finalPlantingCoverage` / `FINAL_PLANTING_VOID_FACTOR` 0.7 | `src/farmbench/engine/timing-curves.ts:1019-1032`; `src/farmbench/engine/crop-completion.ts:838-843` | source-verified | live |
| Prevented-planting uses the same calendar | `src/farmbench/engine/calibrated-finance.ts` RMA `finalPlantingDay: 165` | source-verified | present |
| Replant trigger for sunflower | `src/farmbench/engine/timing-curves.ts:558-611` `REPLANT_TRIGGERS` - **no sunflower key** | source-verified | **absent** |
| Zone replant path requires a trigger | `src/farmbench/engine/crop-zones.ts:1606-1612` (`hasReplantTriggerForCrop`) | source-verified | unreachable for sunflower |

## End-to-end trace

`plant_field` -> planting settlement -> `plantingDateYieldFactor` (slope) x `soilTemperatureGate` -> `finalPlantingCoverage` (Jan day vs 165) -> if late, `FINAL_PLANTING_VOID_FACTOR` x insurance void -> stand. Crusting -> `crustingEmergenceLossFraction` (`crop-zones.ts:1585`) -> replant check (`crop-zones.ts:1606`) only when a trigger exists.

## Source-verified specifics

- The catalog window and the slope agree: the slope midpoint (day 140 = May 20) sits inside May 10-30.
- The 165 final planting is defined once (non-RMA table) and mirrored by the RMA profile, so insurance and settlement cannot disagree.
- The soil-temperature gate is 8 C for sunflower, lower than the 10 C corn/soybean gate, consistent with a frost-tolerant oilseed.

## Gaps

- SUF-04: because `REPLANT_TRIGGERS` has no `sunflower`, `replantTriggered`/`hasReplantTriggerForCrop` never fire for sunflower, so the stage-6 requirement "a replant work order rebinds seed, labour and a machine" cannot be exercised for this crop. The crusting loss itself is still computed for zoned stands; only the replant decision is missing.
