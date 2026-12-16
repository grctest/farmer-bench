# Stage 2 - Freeze fraction

## What works (source-verified)

- `src/farmbench/engine/livestock-reserves.ts#waterFreezeFraction(tMinC, heated)` is a bounded piecewise curve: 0 when heated or above 0 C, 0.25 + 0.5*(-tMin/5) between 0 and -5 C, 0.75 at -5 C, 1 at or below -15 C. It validates tMinC.
- It is the single freeze authority: consumed by `waterAvailabilityForHerd`, `winterRationForHousing` (returning `frozenWaterFraction` and ice-breaking hours), `paddockWaterShare` (1 - freeze*0.9), and the reserve report.
- The herder's drinkable share derives from it in the live tick, so a hard freeze really cuts usable water.

## Gaps for an agent

- `heated` defaults to false, and the housing-kind shortcut in `winterRationForHousing` can mark confined herds heated without an actual heater (see findings F1 in the cold-winter audit) (High, cross-listed).
- The curve's breakpoints are engine-internal; the agent sees the resulting share (Low).

## Verdict

**Functional**: freezing cuts the drinkable share on a published curve.
