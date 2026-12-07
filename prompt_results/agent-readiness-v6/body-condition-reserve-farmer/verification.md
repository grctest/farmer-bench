# Verification

## What was verified

- `get_herd_status` is registered (`foundation.ts:136`) and its handler
  `herdStatus` (`foundation.ts:254`) publishes condition, quality, freeze,
  colostrum, minerals, withdrawal and ration status.
- `track_condition` is an animal-care action (`animal-care.ts:930`).
- `manage_livestock action=reserves` exists (`registry-livestock-depth.ts:214`);
  `manage_forage` exists (`registry-work-order-forage.ts:38`) and its handler
  calls `setForageBudget` (239) and reads `forageAlerts` (347).
- Condition helpers exist: `bodyConditionScore` (`livestock-depth.ts:18`),
  `bcsTrend` (44), `conditionScoreFromHealth` (`livestock-reserves.ts:126`).
- Reserve helpers exist: `waterFreezeFraction` (102), `conditionDrift` (138),
  `dailyMortality` (196), `reserveCoverageDays` (274),
  `reserveCoverageDaysForHerd` (288), `reserveQualityReport` (297).
- `herdDetailNutritionStatus` (`livestock-reserves.ts:840`) and
  `nutritionShareAlerts` (867) have no callers (BC-02).
- `cullValueCents` (`livestock-breeding.ts:90`) is called only at 166 and that
  wrapper has no external callers (BC-03).
- `herdRationStatus` (`livestock-ration.ts:1534`) exposes only ration completeness
  and cover days.

## What was NOT verified

- No dispatcher run, no `bun test`, no check chain, no model provider, no `lat`
  CLI. Runtime **not re-probed**.
- No 365-day fixed-seed simulation → persona profitability not established.
- `realism_v1` cohort/individual attribution was read structurally, not run.
- Exact nominal feed valuation vs inventory lot cost not reconciled.

## Search queries used

Grep tool over `src/farmbench`: `hungerTierForShare|thirstTierForShare|bodyConditionScore|bcsTrend|conditionScoreFromHealth`,
`herdDetailNutritionStatus|nutritionShareAlerts`,
`cullValueCents|livestockSaleValueCents|saleValueForHerd`,
`track_condition|'reserves'|manage_forage|setForageBudget|forageAlerts`,
`reserveCoverageDays|dailyMortality|conditionDrift|waterFreezeFraction|reserveQualityReport`.

## Evidence summary

| Claim | Class |
| --- | --- |
| BC-02 tiers not surfaced | source-verified |
| BC-03 condition not in live cull value | source-verified |
| BC-01 resolved | source-verified |
| Reserves/mortality/forage live | source-verified |
| Persona profitability | not established |

## Fixed setup

Seed 42, current ruleset, standard diversified farm, 365 days, standard herd
detail (realism_v1 where noted). Runtime: **not re-probed**.
