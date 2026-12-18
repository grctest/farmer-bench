# Stage 3 - Feed shortfall

Winter ration consumption, deficit settlement and starvation.

Evidence: **source-verified** unless labelled. No runtime probe was run.

## What works

- **One ration basis.** `winterFeedRationKg` ignores the catalog target and
  returns the calibrated 60 lb/hive reserve = 27.17 kg (bees.ts:98-105,
  calibrated-livestock.ts:545-548); the tick, the feed tool and the feed ETA
  all use it. Prior H1 is resolved.
- Outside the nectar season (which runs day 60-240) each colony consumes
  `calibratedRationKg / winterPhaseCount` per tick, honey first and syrup
  second, and accumulates the unmet remainder into `winterFeedDeficitKg`
  (bees.ts:1452-1476). Over 184 winter days the ration sums to the full
  reserve.
- `settleApiaryWinterAndStorage` (bees-winter-storage.ts:56-88) assesses the
  deficit at **day 365 Night** and at **day 60 Night** (nectar-season start):
  `shortfall = min(1, deficit / calibratedRationKg)` is subtracted as health
  points and proportionally from population, then the deficit is cleared.
- Between assessments, when the feed ETA is zero and the colony is outside the
  nectar season, starvation adds 0.25 health and a 0.2% population decline per
  tick for up to 28 ticks (7 days) (bees-winter-storage.ts:72-88,
  bees.ts:84-87).
- `manage_bees action=feed` consumes a sugar-syrup inventory lot, adds to
  `syrupReserveKg` / value, resets forage dearth and returns `feedEtaTicks` and
  `winterRationKg` (registry-livestock-bees-actions.ts:296-434). Sugar syrup is
  orderable through `order_input` (product `sugar-syrup`, unit kg).

## Gaps for an agent

- **The ETA is in days but named and thresholded as ticks**; the feed alert
  fires at 56 days, not 14 - **N3, Medium**.
- **`winterRisk` never compares stores to the 27.17 kg target**, and
  `get_apiary_quality` omits `syrupReserveKg`, `winterFeedDeficitKg` and the
  target - **N4, Medium**.
- **Feeding requires whole kilograms** (`Number.isSafeInteger`) although the
  target is 27.166 kg and the per-tick ration is fractional - **N11, Low**.
- `starvationTicks` is only reset at the two assessments, not when the colony
  is fed, so a second starvation spell in the same winter has no grace left
  (bees-winter-storage.ts:56-70). Minor, not separately filed.
- Honey is consumed before syrup, so feeding syrup does not protect a honey
  crop the agent intends to harvest; the feed result does not say so. Minor,
  not separately filed.

## Verdict

**Functional and consequential.** The ration basis is now the calibrated one,
running out of feed lowers health and population, and the day-365 / day-60
assessments can kill a colony. The remaining defects are in how the reserve and
ETA are reported, not in whether feeding matters.
