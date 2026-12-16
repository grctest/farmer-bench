# Stage 4 - Pasture failure

## What works (source-verified)

- `src/farmbench/engine/grazing.ts#isPastureGrowingSeason` gates growth by the calendar, and `droughtForageFactor(drought)` returns `DROUGHT_FORAGE_FACTOR` (0.1) - a 90% withering under drought, applied in the regrowth path (grazing.ts line 207).
- `src/farmbench/engine/housing-grazing.ts#pastureGrowthKgHa` produces standing forage with the pasture ceiling, and `advancePaddocksNight` regrows paddocks in season.
- Grazing intake consumes standing biomass (`livestock-tick-helpers.ts#pastureIntake`), and stocking density is measured over the same grazeable acres.

## Gaps for an agent

- A drought event that starts outside the growing season has no visible effect (growth is already off), so the agent cannot tell a drought from winter at the paddock level (Low).
- The 0.1 wither factor is a single constant; the regime's precipitation deficit is already reflected in the weather, so the two can double-count dryness (Low).

## Verdict

**Functional**: pasture feed supply really collapses under drought.
