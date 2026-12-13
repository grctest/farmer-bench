# Stage 6 — Planting calendar: right, too early, too late

**Stage question:** Do the planting slopes and soil gate apply, is there enough season for four cuts, and do replant and insurance paths use the same calendar?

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
| Planting window Apr 1 – May 20 with optimum | `cut_flowers.json` `planting` | source-verified | confirmed |
| Slopes: optimal day 112, 0.003 early / 0.006 late, 5 °C gate | `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES.cut_flowers` (lines 154-160) | source-verified | confirmed |
| Calibrated planting factor and soil gate | `#calibratedPlantingYieldFactor`, `#calibratedPlantingSoilTempGate` | source-verified | confirmed |
| Final planting coverage exists | `#finalPlantingCoverage` | source-verified | confirmed |
| Void factor 0.7 | `#FINAL_PLANTING_VOID_FACTOR` | source-verified | confirmed |
| No final-planting day for cut_flowers | `#NON_RMA_FINAL_PLANTING_DAYS` (no `cut_flowers` key) → `finalPlantingDayForCrop` returns null → `no_deadline_priced` | source-verified | **CF-04 (Medium)** |
| Four cuts fit the season by window design | four windows Jun 1 – Sep 20; per-cut 650 °C-days with base 5 | source-verified (arithmetic) | plausible, not proven |
| Replant path exists | `#replantTriggered`; planting/replant work-order flow | source-verified | confirmed (not re-probed) |
| Insurance paths share the canonical deadline reader | `finalPlantingDayForCrop` | source-verified | confirmed |

## Trace

`plant_crop` → catalog window check → `plantingDateYieldFactor` from slopes → soil gate → `finalPlantingCoverage` returns `no_deadline_priced` because no date is published → `applyPlantCompletion` persists fitness. A late-May planting compresses the four cut windows; source cannot prove all four cuts complete inside 365 days without a runtime run, so that remains unverified.

## Gaps

- CF-04: no final-planting date or RMA profile, so prevented-planting coverage cannot be earned (Medium).
- Whether four cuts are reachable in one season is arithmetic-plausible but not runtime-proven.
