# Stage 7 - Profit

Does a fixed-seed 365-day year reward placing hives and timing harvest to
flyable weather and punish ignoring rain and wind, or is weather purely
cosmetic?

Source-only: no season was run for this audit (RULES.md), so this is a
mechanics argument, not a measured P&L.

## What reaches the P&L

- `forageIndex` multiplies honey gain through `updateColony`
  (`bees.ts:1295-1320`), and honey lots settle at honey grade/price through the
  harvest and sale paths.
- Winter loss, mite treatment (`CALIBRATED_APIARY.varroaTreatmentCentsPerHive`,
  efficacy bands), water hauling and feeding are real costs/risks
  (`bees-winter-storage.ts`, `apiary-quality.ts`).
- Pollination contracts pay from `canonicalPollinationFactor`, which includes a
  forage-weather term.

## What is cosmetic or mispriced

1. **The bloom calendar is two months off** (`bees.ts:688-697`,
   `observe-views.ts:3814-3826`), so honey gain and the bloom alert are gated on the
   wrong days - a real loss of nectar in the actual bloom and a false gap after.
2. **Two weather models** mean honey and pollination cannot both be right for
   the same day (stage 3), so the profit effect of weather is not one number.
3. **Grade ignores flight weather** (stage 6), so timing harvest to a good
   flight window changes quantity but not grade.
4. **The foraging counterfactual is a static hive/lot patch.**
   `runner/lifecycle-drivers-environmental.ts` registers
   `bee-foraging-weather-farmer` through `lotLens`; it does not run
   a 365-day flyable-vs-stormy comparison. The committed reference year is
   unprofitable (README), so there is no profit baseline.

## Verdict

Weather is live and cuts honey gain, so it is not cosmetic. But the bloom
calendar is wrong, two models disagree, and grade does not follow flight
weather, so the year does not yet reward weather-aware apiary management in a
coherent way.

## Fixes

- Fix the calendar mapping with the shared calendar helpers.
- Unify the flightability model.
- Decide and document the grade-weather link.
- Add a fixed-seed paired apiary run (flyable vs stormy window) asserting the
  signed honey/NAV difference.
