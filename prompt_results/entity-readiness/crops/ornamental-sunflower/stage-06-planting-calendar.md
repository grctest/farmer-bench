# Stage 6 — Planting calendar: right, too early, too late

**Stage question:** Do the planting slopes and soil gate apply, is there enough season for bloom cuts, and is a final-planting / prevented-planting date published?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Window May 1 – Jun 15 with optimum May 10–30 | `sunflower_flowers.json` `planting` | source-verified | confirmed |
| Slopes: optimal day 140, 0.003/0.007, 6.7 °C gate | `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES.sunflower_flowers` | source-verified | confirmed |
| Calibrated factor / soil gate | `#calibratedPlantingYieldFactor`, `#calibratedPlantingSoilTempGate` | source-verified | confirmed |
| No final-planting day for `sunflower_flowers` | `#NON_RMA_FINAL_PLANTING_DAYS` (has `sunflower` but not the ornamental) | source-verified | **OS-04 (Medium)** |
| Coverage resolves `no_deadline_priced` | `#finalPlantingCoverage` | source-verified | confirmed |
| Void factor 0.7 | `#FINAL_PLANTING_VOID_FACTOR` | source-verified | confirmed |
| Replant path | `#replantTriggered`; planting flow | source-verified | confirmed (not re-probed) |
| Three cut windows Jul 5 – Sep 25 | `sunflower_flowers.json` `cutting.windows` | source-verified | confirmed |

## Trace

Plant in the window → date factor and soil gate fold into fitness → stand grows → bloom windows open July-September. A late planting compresses the season; whether all three cuts complete is not runtime-proven.

## Gaps

- OS-04: no final-planting date or RMA profile.
