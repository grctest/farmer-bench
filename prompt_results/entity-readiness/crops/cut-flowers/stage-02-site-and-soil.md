# Stage 02 — Site and soil: best and worst ground (`cut_flowers`)

## Stage question
Do soil texture, pH, trafficability, compaction, stones, drainage and rotation history actually reach the `cut_flowers` decision path and get shown to the agent before it commits?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | Pass | source-verified | `get_field_status` publishes trafficability, rotation pressure, stone/compaction reads |
| Reachable | Pass | source-verified | field selection is state-driven, no hidden prerequisite |
| Executed | Pass | source-verified | planting/harvest read field trafficability |
| Effective | Partial | source-verified | pH/water/rotation feed quality; stone/compaction penalties are generic field state |
| Observable & recoverable | Pass | source-verified | `soilTrafficabilityReason`, `rotationPathogenPressure` published |
| Settled & durable | Pass | source-verified | soil state persists on the field |
| Repeatable & economical | n/a | — | follows stage 13 |

## Evidence matrix

| Claim | Exact location | Class | Verdict |
|-------|----------------|-------|---------|
| pH drives crop quality | `src/farmbench/engine/crop-quality.ts` quality assembly; `phQualityFactor` consumed in soil scoring | source-verified | true |
| Trafficability gates harvest | `src/farmbench/tools/registry-work-order-harvest.ts:293-297` (`FIELD_NOT_TRAFFICABLE`) | source-verified | true |
| Rotation pressure is crop-aware and shared Sclerotinia | `src/farmbench/engine/crop-quality.ts:1624-1629` (sunflower, dry_bean, sunflower_flowers, cut_flowers → `sclerotinia`), `:1685` (`rotationPathogenPressure`) | source-verified | true |
| Rotation pressure is read into quality | `src/farmbench/engine/crop-quality.ts:672` (`1 - 0.08 * rotationPathogenPressure(history, cropId)`) | source-verified | true |
| Rotation pressure is published | `src/farmbench/tools/registry/observability.ts:656-663` | source-verified | true |
| Sclerotinia band published for cut_flowers | published only when `cropId === 'dry_bean'` (`observability.ts:664-672`) | source-verified | gap (Medium, CF-SCL-01) |
| Water stress uses flower Ky bands | `src/farmbench/engine/yield.ts:215-216,285-289` | source-verified | true |

## End-to-end trace
`get_field_status` → `observability.ts:460` → reads `field.soil`, `field.trafficable`, `field.fieldHistory` → `rotationPathogenPressure` (`crop-quality.ts:1685`) → returned to agent. Harvest: `harvest_field` → `registry-work-order-harvest.ts:293` refuses untrafficable unless `trafficOverride`. Quality: Night `advanceCropStandTick` → `crop-quality.ts:672` applies rotation haircut → `cumulativeQuality` → harvest grade (`flower-quality.ts:55`).

## Source-verified specifics
- A preceding flower/sunflower/dry-bean stand raises pressure for the next susceptible crop through one shared host group.
- Water stress at `flowering` uses the higher flower Ky (1.3 for cut_flowers), not a grain fallback.

## Gaps
- `sclerotiniaPressure` is not published for `cut_flowers` even though it shares the host group (CF-SCL-01, Medium).
- No flower-specific stone/compaction penalty was found beyond generic field state; treated as an observation, not a defect.
