# Stage 4 - Mowing blackout: does cutting a bloom crop starve the bees?

Verdict: **PARTIAL**. The blackout is real for forage/pasture cuts, but not for
mowing or terminating a bloom crop, and it only reaches seamed colonies.

## What works

- `bloomBonusForField` checks `cutOrdinal`/`clockOrdinal` before the bloom
  branch and returns `nectarMultiplier: FORAGE_DEARTH_FLOOR` (0.3),
  `blooming: false` for `0 <= clock - cut <= 45` (`apiary-quality.ts`
  860-871).
- The daily apiary tick supplies `cutOrdinal = lastForageCutYearIndex * 365 +
  lastForageCutDay` and the current day ordinal (`bees.ts` 1273-1280), so the
  multiplier drops from 1.25 to 0.3 for a seamed colony on a cut field.
- Sustained dearth has a consequence: `forageDearthTicks` increments when
  `bloomMultiplier <= FORAGE_DEARTH_FLOOR` (`bees.ts` 1287-1294) and past the
  28-tick grace the colony loses health and population
  (`bees.ts` 1331-1341; `apiary-gates.ts` 25-28).
- The observation publishes the blackout until day: `cutBlackoutUntilDay =
  cutDay + FORAGE_CUT_NECTAR_WINDOW_DAYS` (`observe-views.ts` 604-608;
  `apiary-quality.ts` 1213-1215).

## What is broken for an agent

1. Only two writers stamp `lastForageCutDay`: the forage cut
   (`forage.ts` 548-549) and the `manage_pasture` cut
   (`field-work.ts` 1664-1669). Harvesting or mowing a blooming cash crop,
   terminating a blooming `cover_mix`, or any other biomass removal does not
   stamp it, so the bloom bonus stays live on a field whose flowers were just
   removed. See F33-03.
2. The blackout is a 0.3 dearth floor, not a zero. With the wildflower gap
   factor (0.55) outside the calendar the effective multiplier is 0.165; with
   no seam it is ignored entirely.
3. There is no tool to clear or shorten the blackout; the agent can only wait
   45 days or move hives.
4. `lastForageCutDay` has no year reset: the ordinals are year-aware, so the
   window is correct across the year boundary, but every field keeps the last
   cut forever and a stale cut from a prior year still participates in the
   "most recently cut field" choice used by the observation
   (`observe-views.ts` 3694-3707; `apiary-quality.ts` 1169-1184).

## Fix

- Stamp `lastForageCutDay`/`lastForageCutYearIndex` from the single biomass-removal
  completion point (harvest, forage cut, terminate cover) rather than two
  bespoke handlers (F33-03).
