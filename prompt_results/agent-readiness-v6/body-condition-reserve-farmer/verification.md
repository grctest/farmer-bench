# Verification - body-condition and reserve farmer

## Fixed setup

No runtime was executed. Every claim is **source-verified**; none is **runtime-probed**. Any future run must record seed (e.g. 1), ruleset, opening scenario ("standard diversified farm"), herd detail level and horizon (365 days); no profitability claim is made here.

## What was verified (source-verified)

- `get_herd_status` (`src/farmbench/tools/registry/foundation.ts:135-170`, handler `:283-560`) and `track_condition` (`src/farmbench/tools/registry/animal-care.ts:903-985`) single registrations with herd prerequisites and pagination.
- Condition authorities: `bodyConditionScore`, `bcsTrend`, `nextBcsHistory` (`src/farmbench/engine/livestock-depth.ts:18-155`); `conditionScoreFromHealth`, `conditionDrift`, `dailyMortality`, `reserveQualityReport`, `allocateProportionalShares`, tier helpers (`src/farmbench/engine/livestock-reserves.ts`); `herdSufficiency`, `settleMortality` (`src/farmbench/engine/livestock-tick-helpers.ts:234-470`); persistence in `src/farmbench/engine/livestock-tick.ts:1700-1730`.
- Forage recovery: `setForageBudget`, `forageCoverDays`, `forageAlerts` (`src/farmbench/engine/forage.ts`; `src/farmbench/tools/registry-work-order-forage.ts:230-350`) and `topUpWinterReserve` with its Night caller (`src/farmbench/engine/livestock-tick.ts:1358`).
- Cull condition pricing (`src/farmbench/engine/livestock-breeding.ts:90-167`; `src/farmbench/tools/registry/animal-care.ts:1040-1080`).
- Tier helpers have no public readout (`herdDetailNutritionStatus`/`nutritionShareAlerts` uncalled outside tests).

## What was not verified

- Any runtime behaviour or profitability.
- Whether the tier omission is deliberate staging; the helpers' doc comments describe an append-only Phase-2 block, and the Night notice uses them, so the omission looks like an unfinished surface.

## Queries used

- grep `bodyConditionScore|bcsTrend|conditionScoreFromHealth|herdSufficiency|reserveCoverageDays|reserveQualityReport|NOMINAL_FEED_VALUE_CENTS_PER_KG|allocateSequentialShares|hungerTierForShare|thirstTierForShare|waterFreezeFraction|conditionDrift|dailyMortality|settleMortality|reserveAlerts` in `src/farmbench/engine`.
- grep `tierHeadsNutrition|cohortNutritionFlags|worstHunger|worstThirst|hungryHeads|herdDetailNutritionStatus|nutritionShareAlerts|rollupCohortsHungerThirst` in `src/`.
- grep `track_condition|feed_livestock|heatedWater` in `src/farmbench`.
- Reads of `engine/livestock-depth.ts`, `engine/livestock-reserves.ts`, `engine/livestock-tick-helpers.ts` (sufficiency/mortality), `engine/livestock.ts` (hunger notice), `engine/livestock-breeding.ts` (cull), `tools/registry/foundation.ts` (herdStatus), `tools/registry/animal-care.ts` (track_condition, cull), `tools/livestock/registry-livestock-depth.ts` (reserves).

## Evidence summary

- Source-verified: all stage mechanics and all three findings.
- Committed-artifact: `lat.md/nutrient-herd-detail.md#Body condition and hazards`, `#Reserves and mortality`.
- Runtime-probed: none.
- Historical: BC-01 confirmed resolved; BC-02 re-confirmed; BC-03 not reproduced.
