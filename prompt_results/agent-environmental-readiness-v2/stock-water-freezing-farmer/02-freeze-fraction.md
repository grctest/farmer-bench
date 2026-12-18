# Stage 2 - Freeze fraction

Design basis: `lat.md/nutrient-herd-detail.md#Reserves and mortality`, `lat.md/land-water.md#Water operations`.

## What works (source-verified)

- `src/farmbench/engine/livestock-reserves.ts#waterFreezeFraction(tMinC, heated = false)` (lines 100-110) is a bounded, validated piecewise curve:
  - `heated` or `tMinC > 0` -> 0
  - `tMinC <= -15` -> 1
  - `tMinC <= -5` -> 0.75
  - otherwise `0.25 + 0.1 * (-tMinC)` (0.25 at 0 C, rising to 0.75 at -5 C)
- It is the single freeze authority: 11 call sites across reserves, paddock share, winter ration, stock-water check, water-system status, the herd tick and husbandry. It is consumed by `drinkableWaterShare` (`livestock-tick-helpers.ts` lines 171-203), `paddockWaterShare` (`grazing.ts` lines 539-547), `reserveQualityReport` and the Night tick's `frozenFraction` stamp (`livestock-tick.ts` line ~314).
- `updateLivestock` (`livestock.ts` lines 230-269) keeps frozen water in the physical reserve and consumes only the drinkable share, so a freeze really cuts intake, production, condition and raises mortality rather than deleting water.

## Gaps for an agent

- Two weather authorities feed the same curve. The herd tick uses the regime-aware `runWx` (`livestock.ts` lines 426-431), but `waterSystemStatus` (`water-operations.ts` lines ~283-286) and `checkStockWater` (lines ~588-590) call raw `dailyWeather(seed, day)`. Regime shifts move tMinC by up to +/-2 C (`weather.ts#applyClimateRegime` lines ~1400-1430) plus heat-spike uplift, so a stock-water check can report "clear" on a day the tick freezes the herd (finding SW-4).
- `winterRationForHousing` defaults `heated` to `housing === 'confined'` (`grazing.ts` line 606): a confined herd with no heater is reported 0% frozen with 0 ice-breaking hours in the winter-ration readout (finding SW-8).
- The `heated` flag on a herd is permanent once written (findings SW-1, SW-3), so after one thaw or one `heated: true` fill the curve returns 0 for the rest of the season.
- The curve's 0.25 base at 0 C and the 0.25 -> 0.75 slope are still engine-internal; `lat.md/nutrient-herd-detail.md` now publishes only the -5 C (75%) and -15 C (100%) plateaus (finding SW-12).

## Verdict

**Functional**: freezing cuts the drinkable share on a bounded published curve, but the weather input and heater flag are not consistent across its consumers.
