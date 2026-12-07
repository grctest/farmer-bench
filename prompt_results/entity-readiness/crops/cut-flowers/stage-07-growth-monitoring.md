# Stage 07 — Growth, monitoring and the four-cut stand (`cut_flowers`)

## Stage question
Do stand creation, GDD, stage, climate advance, photoperiod and stage fractions advance to `flowering` on each cycle, and does `get_field_status` publish population, cut number, stage, GDD-to-next-cut, predicted flowering day, stress and next enabling tool? Does the stand regrow after a cut?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | Pass | source-verified | `get_field_status` |
| Reachable | Pass | source-verified | any planted field |
| Executed | Pass | source-verified | Night tick advances stand |
| Effective | Pass | source-verified | stage/gdd persist and change |
| Observable & recoverable | Pass | source-verified | flowerCutting block published |
| Settled & durable | Pass | source-verified | stand persists across tick |
| Repeatable & economical | Pass | source-verified | regrow branch retains stand |

## Evidence matrix

| Claim | Exact location | Class | Verdict |
|-------|----------------|-------|---------|
| Stand creation with flower ledger | `src/farmbench/engine/crop-completion.ts:1084-1146` | source-verified | true |
| Stage advance | `src/farmbench/engine/phenology.ts:608-700` (`advanceCropStandTick`) | source-verified | true |
| Stress weights for flowers | `src/farmbench/engine/phenology.ts:812-813` | source-verified | true |
| Field status publishes cut counter, expected cuts, GDD-to-next-cut, enabling tool | `src/farmbench/tools/registry/observability.ts:685-699` | source-verified | true |
| Field status publishes predicted flowering day | `observability.ts:674-683` | source-verified | true |
| Zoned view publishes cut counter | `src/farmbench/engine/observe-views.ts:1998-2004` | source-verified | true |
| Stand regrows after non-final cut | `crop-completion.ts:1572-1589` (stage reset to `planted`, gdd 0, cut ledger +1) | source-verified | true |
| Final cut clears stand | `crop-completion.ts:1560-1571` | source-verified | true |

## End-to-end trace
`plant_crop` → `createCropStand` → Night `advanceStandDayWithClimate` → `effectiveGddForDay` → `advanceCropStandTick` → `stageForStandGdd` → `predictedFloweringDayFor` → `get_field_status` (`observability.ts:460`) → agent books cut when ready → regrow.

## Source-verified specifics
- The prompt's CF-04 caveat ("cut counter absent from field status") is **no longer true** in current source; the counter is published at `observability.ts:685-699`. Recorded as a resolved prior item, not a finding.
- `gddToNextCut` is computed as `gddTarget - gddAccrued`, which after a cut reset correctly represents the next cycle.

## Gaps
- Stem-length / bloom-quality outlook is not published in field status (carried to stage 08).
