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

## Enhancement pass

Re-verified against current `src/farmbench` (read/grep only; no bash, no test
run, no dispatcher, no model provider, no lat CLI):

- BC-02 **confirmed**: `herdDetailNutritionStatus` (`livestock-reserves.ts:840`)
  and `nutritionShareAlerts` (`:867`) remain uncalled; `herdRationStatus`
  (`livestock-ration.ts:1534-1564`) still omits worst tier/affected heads. The
  Night loop emits `HERD_HUNGER_THIRST` notices only for non-herd detail
  (`livestock.ts:579-607`).
- BC-03 **invalidated**: `defaultCullPriceCentsPerHead`
  (`livestock-breeding.ts:148`) calls `cullValueCents` at `:166` and is live in
  the sale path (`registry-livestock.ts:2484-2532,2694`), the economic cull
  (`animal-care.ts:1078-1086`) and quote surfaces (`livestock-processing.ts:1080`,
  `quotes.ts:440,571`, `observe-views.ts:1047`), all passing herd condition.
- BC-01 **still resolved**: no `feed_livestock` match in `src/farmbench`.
- NEW-01 **added**: reserve-cover alerts and `herdDecisionProjection` use fixed
  5 kg/30 L per head/day (`livestock-reserves.ts:719-722,765`;
  `observe-alerts.ts:2485-2489,2637,3079-3086`) while the catalog carries
  species-specific needs (`catalog/data/animals/animals.json`) and
  `herdStatus` uses them (`foundation.ts:340-341`).
- NEW-02 **added**: `herdStatus` publishes `conditionScore` with no basis tag
  (`foundation.ts:401-403`), although the score is weight-based or health-derived
  depending on the herd (`livestock-tick-helpers.ts:285-291`).
- Stage 7 was edited because its "wrapper has no external callers / live sale
  path never uses it" claim is demonstrably wrong; other stage documents were
  re-checked (helpers, line anchors, history cap of 14 at
  `livestock-depth.ts:149-162`, `care.ts:263-269`,
  `registry-work-order-forage.ts:239,347`) and left unchanged.

Grep queries used (read/grep tools): `herdDetailNutritionStatus|nutritionShareAlerts`;
`cullValueCents|conditionFactor`; `auctionBookValueCentsPerHead|defaultCullPriceCentsPerHead`;
`liveSaleListedPriceCentsPerHead|cullQuoteForHerd|calfPreSaleQuote`;
`worstHunger|worstThirst|hungryHeads|thirstyHeads|affectedHead`;
`rollupCohortHungerThirst|rollupCohortNutritionFlags`; `nextBcsHistory`;
`conditionScoreHistory` (livestock-tick.ts); `reserveAlerts(`; `feed_livestock`.

Evidence classes: all enhancement-pass claims are **source-verified**; no
runtime evidence was produced. Counts: 1 confirmed / 0 corrected / 1
invalidated / 2 new.
