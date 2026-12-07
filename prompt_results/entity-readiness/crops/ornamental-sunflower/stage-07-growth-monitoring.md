# Stage 07 — Growth and monitoring (`sunflower_flowers`)

## Stage question
Do stand creation, GDD, stage, climate advance, photoperiod and stage fractions advance the stand to the bloom stage, and does `get_field_status` publish population, stage, predicted bloom, pollination status, water/nitrogen stress, stem-quality outlook and next enabling tool?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | Pass | source-verified | `get_field_status` |
| Reachable | Pass | source-verified | |
| Executed | Pass | source-verified | Night tick |
| Effective | Pass | source-verified | stage/gdd change |
| Observable & recoverable | Pass (partial) | source-verified | cut counter, bloom date; no stem-quality outlook |
| Settled & durable | Pass | source-verified | |
| Repeatable & economical | Pass | source-verified | regrow branch |

## Evidence matrix

| Claim | Exact location | Class | Verdict |
|-------|----------------|-------|---------|
| Stand creation with flower ledger | `src/farmbench/engine/crop-completion.ts:1084-1146` | source-verified | true |
| Stage advance | `src/farmbench/engine/phenology.ts:608-700` | source-verified | true |
| Stress weights for sunflower_flowers | `phenology.ts:813` | source-verified | true |
| Cut counter + GDD-to-next-cut + enabling tool published | `src/farmbench/tools/registry/observability.ts:685-699` | source-verified | true |
| Predicted flowering day published | `observability.ts:674-683` | source-verified | true |
| Pollination status observable | `src/farmbench/engine/observe-alerts.ts:2934,3051` | source-verified | true |
| Water/N stress published | field status water and N blocks (`observability.ts`) | source-verified | true |
| Stem-quality outlook published | not found | source-verified | gap (Medium, OS-OBS-01) |
| Regrow after non-final cut | `crop-completion.ts:1572-1589` | source-verified | true |

## End-to-end trace
`plant_crop` → stand → Night `advanceStandDayWithClimate` → `advanceCropStandTick` → `stageForStandGdd` → `get_field_status` → agent.

## Source-verified specifics
- The cut counter and GDD-to-next-cut are published (the prompt's OS-04 caveat is stale in current source).
- Pollination status surfaces at bloom for pollination-dependent crops.

## Gaps
- OS-OBS-01: stem-length/bloom-quality outlook not published.
