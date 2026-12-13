# Stage 6 — Planting calendar: right, too early, too late

**Stage question:** Is the Sep 1 – Oct 5 window real, do the planting-timing factors apply to a null-yield crop coherently, and does a replant produce a new stand?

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
| Window Sep 1 – Oct 5, no optimum | `src/farmbench/catalog/data/crops/cover_mix.json` `planting.window`, `optimal_window: null` | source-verified | confirmed |
| Planting slopes exist (optimal day 258, 0.001 early / 0.003 late, 4 °C gate) | `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES.cover_mix` (lines 142-149) | source-verified | confirmed |
| Calibrated planting factors consume the same table | `src/farmbench/engine/timing-curves.ts#calibratedPlantingYieldFactor`, `#calibratedPlantingSoilTempGate` | source-verified | confirmed |
| Final planting day 278 is published | `src/farmbench/engine/timing-curves.ts#FINAL_PLANTING_DAYS` (`NON_RMA_FINAL_PLANTING_DAYS.cover_mix: 278`, line 970) | source-verified | confirmed |
| Void factor 0.7 | `src/farmbench/engine/timing-curves.ts#FINAL_PLANTING_VOID_FACTOR` | source-verified | confirmed |
| Yield factors are inert for a null-yield crop | `plantingDateYieldFactor` multiplies yield; `cover_mix` has `yield_ceiling: null` | source-verified | **partial by design** |
| Planting fitness still reaches stand quality | `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` folds date/herbicide/carryover into planting fitness | source-verified | confirmed |
| Replant is a real work order path | `src/farmbench/engine/timing-curves.ts#replantTriggered`; planting tool replant flow | source-verified | confirmed (not re-probed) |
| Insurance prevented-planting uses the same calendar | `finalPlantingDayForCrop` is the canonical reader | source-verified | confirmed |

## Trace

`plant_crop{cover_mix}` → catalog window check → `plantingDateYieldFactor`/soil gate from `PLANTING_SLOPES` → `finalPlantingCoverage('cover_mix', day)` returns `covered` before day 278 and `void_uninsured` after, applying `FINAL_PLANTING_VOID_FACTOR = 0.7` to fitness → `applyPlantCompletion` persists the stand with fitness. Because the crop has null yield and no price, the date factors only move stand fitness/biomass, never a cash figure.

## Gaps

- The yield-slope semantics are economically inert; the real consequence of late planting is biomass/N-credit loss via fitness, which is coherent but indirect (documented, not a defect).
- The soil gate is 4 °C while the catalog GDD base is 0 °C (CM-09).
- No runtime probe; replant rebinding is source-verified only.
