# Stage 6 - Condition follow-through

Goal: `track_condition mode=start|stop`, `get_welfare_report`, `manage_livestock action=inspect|reserves|feed`, `get_herd_status` after a session; verify `bodyConditionScore`, `bcsTrend`, `conditionDrift`, `feedHazardTrigger` callers, bounded history, and whether real weight/condition changes reach welfare, growth or sale value.

## Fixed setup

Seed `1`, `realism_v1`, canonical opening, 365 days. No probe run: runtime not re-probed.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Condition from weight | `bodyConditionScore(kgLive, kgTarget)` (`src/farmbench/engine/livestock-depth.ts:18-25`) called from the tick at `src/farmbench/engine/livestock-tick-helpers.ts:288` | source-verified |
| Weight feeds condition | `runWeighSession` writes `avgWeightKg` (`herd-work.ts:406-421`); the next Night tick derives condition from it | source-verified |
| Trend | `bcsTrend` (`livestock-depth.ts:31-37` + implementation) reads the bounded 14-entry history (`nextBcsHistory`, `livestock-depth.ts:nextBcsHistory`, retention 14) | source-verified |
| Track start/stop | `track_condition` (`src/farmbench/tools/registry/animal-care.ts:900-955`): start seeds history from the current score, stop deletes it; invalid mode is rejected | source-verified |
| Welfare read | `herdWelfare`/`farmWelfare` (`src/farmbench/engine/livestock-welfare.ts`) via `get_welfare_report` (`animal-care.ts:855-899`) | source-verified |
| Condition drift | `conditionDrift` (`src/farmbench/engine/livestock-reserves.ts`) called from `src/farmbench/engine/livestock.ts:317` inside `updateLivestock` | source-verified |
| Feed hazard | `feedHazardTrigger` called by `feedHazard` (`livestock-depth.ts:129`), reached from the Night tick's `feedHazardLotNotice` (resolved in current source, per the prompt's HW-04 note) | source-verified |
| Reserves / feed tools | `manage_livestock action=reserves|feed|inspect` through `manageLivestock` (`registry-livestock.ts:253-425`) | source-verified |
| Weight reaches sale value | `cullQuoteForHerd` -> `liveSaleListedPriceCentsPerHead` (`registry-livestock.ts:2533-2626`) | source-verified |
| Weight reaches growth | `startingWeightKg = herd.avgWeightKg ?? age curve` in the Night tick (`livestock-tick.ts:546-553`) | source-verified |
| Advisory-only split | `reserveCoverageDays`/`conditionDrift` are priced through mortality/condition, while the welfare band and premium are derived reads (`livestock-welfare.ts#welfareBand`, `#welfarePremiumMultiplier`) | source-verified |

## Trace

Weigh/trim/drench session -> `HerdState.avgWeightKg`/`conditionScoreHistory`/`treatments` -> Night tick `bodyConditionScore`, `conditionDrift`, `nextBcsHistory` -> `HerdState.conditionScore` and history -> welfare score/band -> premium multiplier at sale; weight also enters cull quotes and next-tick growth. No named helper in this chain is orphaned: each has a production caller.

## Verdict

Functional (source-verified).
