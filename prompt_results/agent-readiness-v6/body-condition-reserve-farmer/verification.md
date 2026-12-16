# Verification

## Evidence basis
- Ruleset `realism_v1`; 365-day/1,460-tick horizon; documented `--seed 1`; default opening; livestock detail `individual` by default (per-read `herd`/`cohort` still selectable).
- Runtime probing: **none** (no operator authorization) → no `runtime-probed` claim.

## What was checked
- Symbol existence and owners: `bodyConditionScore`, `bcsTrend`, `nextBcsHistory`, `conditionScoreFromHealth`, `herdSufficiency`, `settleMortality`, `reserveCoverageDays`, `reserveCoverageDaysForHerd`, `reserveQualityReport`, `NOMINAL_FEED_VALUE_CENTS_PER_KG`, `allocateSequentialShares`, `hungerTierForShare`, `thirstTierForShare`, `waterFreezeFraction`, `conditionDrift`, `dailyMortality`, `herdDetailNutritionStatus`, `nutritionShareAlerts`, `reserveAlerts` in `src/farmbench/engine/livestock-reserves.ts`, `livestock-depth.ts`, `livestock-tick-helpers.ts`.
- Caller search: `herdDetailNutritionStatus`, `nutritionShareAlerts`, `feed_livestock`.
- `src/farmbench/tools/registry/foundation.ts#herdStatus` read to confirm which reserve fields are published.
- `track_condition` registration at `src/farmbench/tools/registry/animal-care.ts:902`.
- Cull condition pass-through at `animal-care.ts:1340`; no `feed_livestock` in `src/`.

## Evidence classes
- source-verified: all claims.
- historical: BC-01/02/03 ids from the prompt.
- runtime-probed: none.

## Limits
No tests, check chain, live provider or dispatcher probe. Economic viability not concluded. Frontend docs out of scope.
