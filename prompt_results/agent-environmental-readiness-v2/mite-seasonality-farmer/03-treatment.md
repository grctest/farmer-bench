# Stage 3 - Treatment: efficacy, withdrawal, real reduction?

Verdict: **PARTIAL** - the treatment is functional, but growth is not suppressed during it and the reported post-treatment level is optimistic.

## Evidence

`manage_bees treat` (`registry-livestock-bees-actions.ts` 562-839):

- refuses an inactive colony (579-585), an active treatment or withdrawal
  (586-595), and honey on the hive without `force` (596-609);
- requires a `mite-treatment` inventory lot (611-648);
- applies immediate efficacy to the mite level (673-675) and returns it
  (817-821);
- sets `miteTreatment` with `startingMiteLevel`, `immediateKnockdownApplied:
  true`, and `honeyWithdrawalUntilTick = ticks + (mite_treatment_days +
  mite_post_treatment_withdrawal_days) * 4` (676-748) - 42 + 14 days from
  `apiary.json` 20-21;
- the tick accumulates growth and, after 42 days, sets
  `miteLevel = startingMiteLevel * (1 - mite_cumulative_efficacy) +
  accumulatedMiteGrowth` (`bees.ts` 1407-1441).

## What is broken for an agent

1. **Growth continues during treatment.** The tick's normal
   `updateColony` mite growth runs before the treatment block, and
   `accumulatedMiteGrowth` adds it back at the end. A 42-day treatment in peak
   season can finish with a higher mite load than it started, even though the
   tool advertises 83% immediate and 92% cumulative efficacy. The tool's
   returned `miteLevelAfterTreatment` ignores that future growth. See F39-01.
2. The 42-day treatment plus 14-day withdrawal is 56 days of no harvest/sale,
   and a treatment started late leaves the agent in withdrawal at winter; there
   is no deadline advisory (shared with the winter lens).
3. Efficacy values are catalog estimates (provenance `low`, `apiary.json` 32),
   though they sit inside the calibrated 80-95% band (`calibrated-livestock.ts`
   381-382).

## Fix

- Suppress or scale mite growth while a treatment is active, and re-report the
  projected end level including expected growth (F39-01).
