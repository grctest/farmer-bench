# Stage 5 - Varroa carryover: does mite pressure compound overwinter losses?

Verdict: **WORKS** - mites reach both colony health and the winter-loss roll.

## Evidence

- Mite growth is `daily_mite_growth * varroaSeasonFactor(day, tMaxC) * MITE_SEASONAL_GAIN / 4`
  per tick (`bees.ts` 1319-1323; `apiary-quality.ts` 93-104; gain 26 at
  `bees.ts` 73).
- Above `MITE_HEALTH_DEBIT_THRESHOLD` (0.5, `bees-mite-constants.ts`) a colony
  loses 0.5 health per tick (`bees.ts` 74-75, 450-455).
- The winter-loss roll adds `0.25 * miteShare` where `miteShare` is the
  normalized mite load (`calibrated-livestock.ts` 466-469), so untreated mites
  can push a colony from a 30% to a 55%+ loss chance.
- Treatment reduces mites immediately and cumulatively over 42 days with a
  56-day withdrawal (`registry-livestock-bees-actions.ts` 649-686, 742-748;
  `bees.ts` 1407-1441; `apiary.json` 20-23), and treatment is guarded by
  honey-on-hive and active-withdrawal refusals (586-609).

## What is broken for an agent

- The agent is never told the mite contribution to winter loss; `winterRisk`
  only bands at 0.25 and the loss fraction is internal. See F37-L1.
- Treatment started late (within 56 days of winter) leaves the colony inside a
  withdrawal at day 365 and the honey unsaleable; the tool returns the
  withdrawal day but there is no winter-deadline warning.

## Fix

- Add a winter-treatment deadline advisory (last safe treatment day =
  day 365 - withdrawal days) to the mite alert (`bees.ts` 893-907).
