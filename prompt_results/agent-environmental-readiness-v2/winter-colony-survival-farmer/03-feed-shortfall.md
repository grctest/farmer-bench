# Stage 3 - Feed shortfall

## What works (source-verified)

- `settleApiaryWinterAndStorage` (bees-winter-storage.ts) assesses the accumulated winter feed deficit at autumn (day 365) and spring nectar start: the shortfall fraction `min(1, deficit / calibratedRationKg)` is subtracted as health points and proportionally from population, then cleared.
- Between assessments, when out of nectar season and the feed ETA (`beeFeedTicksRemaining`, operational-rule-helpers.ts:78) has run out, starvation adds health loss and a small population decline until grace ticks are exhausted.
- The daily ration is `(calibratedRationKg / winterPhaseCount) * 4`, so the target matters.
- Feeding is a real action (`manage_bees feed`), consuming syrup/inventory.

## Gaps for an agent

- **The live feed target is the catalog 15 kg, not the calibrated 60 lb (27.2 kg) reserve.**
  `bees.ts` line 1139 uses `winterFeedRationKg(rules.winter_feed_target_kg)`
  (apiary.json `winter_feed_target_kg: 15`), while
  `calibrated-livestock.ts#calibratedWinterRationKg()` returns
  `CALIBRATED_APIARY.winterReserveLbPerHive / 2.20462` = 27.2 kg and is used as
  the default in `winterLossFraction`. The two disagree about what "full" is
  (High - the prompt's caveat).
- The feed ETA is not published per colony in orientation (Low).

## Fix

Use `calibratedWinterRationKg()` (or reconcile the catalog value to 60 lb) in `bees.ts`, and publish the target, reserve and ETA in `get_apiary_quality`.
