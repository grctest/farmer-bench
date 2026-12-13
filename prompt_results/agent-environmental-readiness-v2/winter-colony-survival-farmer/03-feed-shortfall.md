# Stage 3 - Feed shortfall: ration penalty, feed ETA, starvation

Verdict: **WORKS** with a calibration split.

## Evidence

- Outside the nectar season (catalog days 60-240), each tick consumes
  `winter_feed_target_kg / winterPhaseCount` from honey then syrup and
  accumulates `winterFeedDeficitKg` (`bees.ts` 1445-1469; `winterPhaseCount`
  1070-1074).
- At day 365 night (autumn) and day 60 night (spring) the shortfall fraction
  `min(1, deficit / ration)` is subtracted from health and proportionally from
  population, then the deficit and starvation ticks reset
  (`bees-winter-storage.ts` 56-70).
- Between assessments, an empty reserve (`beeFeedTicksRemaining <= 0`,
  `operational-rule-helpers.ts` 78-92) adds a health/population debit until the
  28-tick grace is exhausted (`bees-winter-storage.ts` 72-88;
  `bees.ts` 79-81).
- `manage_bees feed` converts a `sugar-syrup` inventory lot into syrup reserve
  and resets dearth ticks (`registry-livestock-bees-actions.ts` 294-432), and
  the feed ETA is returned by both the tick and the tool.

## What is broken for an agent

1. **The live winter ration contradicts the calibrated reserve.** The tick
   uses the catalog `winter_feed_target_kg = 15` kg (`apiary.json` 19;
   `bees.ts` 1141-1143), while `CALIBRATED_APIARY.winterReserveLbPerHive` is
   60 lb = 27.2 kg (`calibrated-livestock.ts` 377, 415-417). The calibrated
   helper is only a fallback default inside `winterLossFraction` (461), which
   the tick overrides with 15 kg. A colony fed to 15 kg therefore looks fully
   provisioned to the loss roll while carrying barely half the calibrated
   reserve. See F37-01.
2. The starvation check runs after the day's ration is consumed, so a colony
   that exactly finishes its reserve starts accruing starvation on the same
   day (`bees-winter-storage.ts` 72-88). One-day over-punishment. See F37-L2.
3. `beeFeedTicksRemaining` is `Infinity` when daily feed is zero
   (`operational-rule-helpers.ts` 88-90), and `Infinity` is not JSON-safe; the
   catalog always has a positive target today, but a zero target would leak
   `Infinity` into the observation.

## Fix

- Reconcile the catalog target with the calibrated 60 lb reserve (raise
  `winter_feed_target_kg` or document why 15 kg is authoritative), and publish
  the basis in the feed response (F37-01).
