# Stage 7 - Profit

Goal: measure corrected-pH sufficiency and yield against spend across the season and a second application cycle; the three-season staleness window may exceed the 365-day horizon, reported separately. Technical support and economic viability are separate.

## Fixed setup

Seed `1`, `realism_v1`, canonical opening, 365-day horizon. No probe run: runtime not re-probed, no seed-level profit claimed.

## Evidence matrix (technical support)

| Effect | Settlement symbol | Result | Class |
|---|---|---|---|
| Lime spend | `applyLimeWorkOrder` fertilizer/inventory posting (`src/farmbench/engine/crop-operations.ts:763-787`) | cash/inventory out | source-verified |
| pH gain | `applyLime` (`src/farmbench/engine/soil.ts`) | persisted soil pH up, capped by the model | source-verified |
| Sufficiency return | `phQualityFactor` x `nutrientSufficiency` -> agronomy -> yield | quality/yield response | source-verified |
| Retest credit | `settleSoilTestNitrateCredits` (`src/farmbench/engine/soil-test.ts`) | N credit once | source-verified |
| Stale drag | `limeStalenessYieldFactor` 0.97 without retest (`src/farmbench/engine/soil-grading.ts:508-510`) | 3% yield drag retained | source-verified |
| Class ceiling | `soilClassYieldMultiplier` | liming cannot lift a class ceiling | source-verified |
| NAV | `src/farmbench/engine/scoring.ts#computeNav` | soil/stand/cash marks | source-verified |
| Horizon arithmetic | `LIME_STALE_SEASONS` 3 (1,095 days) vs 365-day run; live default `LIME_STALE_DAYS_WITHIN_HORIZON` 274 | three-season rule cannot mature in one run | source-verified |
| Year boundary | absolute-day ordinals for lime stamps and tests (`src/farmbench/core/calendar.ts#absoluteRunDay`) | staleness ages across rollover | source-verified |
| Invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | soil/lime/test shapes validated | source-verified |

## Repeat cycle

A second lime application is possible while pH stays under the 7 ceiling, and the VRA path can book per-zone orders; inventory and spreader capacity bound it. The stale-lime penalty resets with a fresh test or application. No runtime evidence proves a second cycle completes without a harness fault; **not re-probed**.

## Economic viability

Source-derived: lime cost (tons x per-ton price), spreader and fuel/wear, operator time, test fees; returns only through pH sufficiency and the class ceiling. The 274-day within-horizon staleness window is shorter than the three-season rule, so a run can end before the published rule matures. Whether liming pays on seed `1` is **not established** and requires an authorized fixed-seed run.

## Verdict

Technical support: wired and reconcilable (source-verified). Economic result: **not established**.
