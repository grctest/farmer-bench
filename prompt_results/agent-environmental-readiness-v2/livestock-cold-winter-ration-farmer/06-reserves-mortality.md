# 06 — Reserves and mortality

## Scope

Cover days and cold-driven mortality settlement.

## What the design says

- `lat.md/nutrient-herd-detail.md#Reserves and mortality`: reserve quality,
  frozen water, body-condition drift and expected daily mortality.
- `lat.md/livestock-systems.md#Nutrition and growth`:
  `herdSufficiency` resolves feed and water sufficiency before production
  scales; `updateLivestock` consumes the reserve and settles loss.
- `lat.md/livestock-systems.md#Welfare and husbandry`: thermal, water-freeze
  and mineral reserve updates for one herd tick.

## What works

- `reserveCoverageDays` (`livestock-reserves.ts:272`) is a correct
  `reserve / dailyNeed`; probe `reserveCoverageDays(560, 224) = 2.5`. The
  `dailyNeed` matches the cold-uplifted winter ration.
- `dailyMortality` (`livestock-reserves.ts:194`) is a correct pure function:
  feed 0 → rate 0.0202 (cause `feed`); feed 1 → 0.0002. Cold/thermal is folded
  in via `settleMortality`'s `extraMortalityRate`.
- Cold-driven demand does consume reserves: probe day 276 (10 beef) moves
  56 kg/tick from hay/silage inventory into the herd reserve and consumes it,
  and the `feed` account is charged the consumed value.
- `updateLivestock` has a mortality-debt mechanism (`tickMortalityDebt`) so
  fractional daily rates accumulate into integer head loss; the ledger and
  herd value are reduced via `removeHeadAndValue`.
- The winter feed budget is cold-aware: `manage_forage action=budget` uses
  `winterStoredForageDemand` → `dailyWinterStoredForageRationKgPerHead`
  (`tMinC = -2`, `cropYearDay = 350`), so the +12% cold uplift is in the
  budget target. `forageCoverDays` uses the same mid-winter allowance.

## What is broken or missing

- **F-01 (Critical) makes the mortality settlement fire spuriously.** On every
  freezing winter day the integer top-up (`56 kg`) is compared against the
  fractional need (`56.00000000000001 kg`): `starved = true` → health −2.5/tick
  → health 0 in ~10 days and the herd dies even with adequate reserves. This
  dominates the whole reserve/mortality loop and masks the intended
  reserve-shortage signal.
- **F-03 (High): cover days are wrong in the observation.** `get_observation`
  uses `RESERVE_REPORT_INPUT` (`dailyFeedKg: 5`, `tMinC: 10`):
  560 kg / (5 × 10) = 9.6 days shown vs the true 2.5 days; `get_herd_status`
  shows 4 days at the 12 kg baseline. Neither subtracts the cold uplift. Cold
  water (`frozenWaterFraction`) from the same defaults is always 0, so the
  reserve alert's frozen-water branch never fires.
- **Water freezing is not persisted for opening herds** (F-02): no
  `waterQuality` object means `retainedWaterQuality` is empty, so
  `water:freeze` never fires and `get_observation.frozenFraction` stays 0.
  The live `waterAvailabilityForHerd` still uses
  `waterFreezeFraction(tMinC, heated)` and does reduce drinkable water.
- **No cold-death attribution in the read.** `dailyMortality`'s `causes` are
  internal; the observation does not show `causes`, so an agent sees head loss
  without a cause unless the `HERD_ATTRITION` notice fires (which is only for
  predation/heat/parasite value loss, not thermal starvation).
- **`reserveAlerts` never checks water days remaining** — only feed days,
  frozen water, and falling condition; a herd with a huge feed reserve and
  zero water does not get a reserve alert from `domainObservationAlerts`.

## How to fix

- Fix F-01 first (tolerance in `updateLivestock` and/or no round-down in
  `consumeStoredForage`).
- Fix F-03: pass the resolved day weather `tMinC` and the species/winter daily
  need into `reserveQualityReport` and `reserveAlerts`; add a water-days check
  to `reserveAlerts`.
- Publish the day's computed `waterAvailability`/`frozenFraction` on the
  observation even when the herd has no `waterQuality` state.
- Surface `dailyMortality` causes and the actual `feedSufficiency` /
  `waterSufficiency` in the observation so the agent can trace a loss.
- Add a test that a 10-head herd with 2.5 days of winter feed and no water
  heater (a) declines and (b) dies from a named cause; and that with feed +
  heater + shelter it survives.

## Status

- Evidence class: `source-verified` + `runtime-probed`
- Outcome: **the reserve/mortality helpers are correct pure functions, but the
  cold path turns them against the farmer and the read side hides the
  shortage.** F-01, F-02, F-03.
