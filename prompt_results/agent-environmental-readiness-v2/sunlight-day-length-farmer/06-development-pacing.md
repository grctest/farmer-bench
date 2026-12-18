# Stage 6 - Development pacing

Whether GDD-driven stage transitions change quality, pest and harvest timing
instead of being cosmetic labels. **Source-verified**; no runtime probe was run.

## What works

- Stage is engine state, not a label: `stageForGdd`/`stageForStandGdd` feed
  `advanceCropStandTick` (`src/farmbench/engine/phenology.ts`, ~700-799), and the
  stage drives kill gates
  (`src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates`), pest
  susceptibility (`agronomy.ts#pestPressureComponents`), harvest readiness
  (`registry-work-order-harvest.ts`, ~285 `stand.stage === 'mature'`), flower
  cut windows and the daily quality channels.
- `src/farmbench/engine/phenology.ts#dailyQualityProduct` folds each day's
  stress into cumulative quality, so a longer stay in a stressy stage costs
  more.
- Field status marks the flowering projection advisory and states its flat-rate
  basis (`observability.ts`, ~713-722), which is an improvement over the
  unlabelled projection of the previous audit.

## Gaps for an agent

- **The projection is still flat-rate and does not update with progress.** The
  `predictedFloweringDay` stored on a stand is recomputed on every tick from
  planting day and `CALIBRATED_DAILY_GDD` (12) alone
  (`phenology.ts#advanceCropStandTick`, ~755-758; constant ~15). The
  weather-driven path exists - `predictedFloweringDayFor` accepts `dailyGddByDay`
  (~22-71) and `#projectedAnthesisDayPercentiles` (~78-104) samples it - but no
  production caller supplies a series (grep: only internal uses). A stand that
  is two weeks behind still displays the same flowering date. The same flat rate
  drives `#frostEscapeProjectionFor` (~127-162). (Medium, M4)
- `SEASON_GDD_PER_DAY` (12) in `src/farmbench/engine/varieties.ts` (~244)
  duplicates `CALIBRATED_DAILY_GDD` (12), so the two projections can drift
  independently (Low, L8).
- Stage-gated hazard imminence from the *actual* GDD rate (frost, heat, pest
  window) is still not projected; frostRisk is published from the flat rate only
  (Low).
- The day-length phase error (H1) shifts every photoperiod-influenced stage
  date for winter wheat.

## Verdict

**Functional**: stages really drive quality, pests and harvest timing. The
decision-support projections around them are advisory and disconnected from
observed progress.
