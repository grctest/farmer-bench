# Stage 4 - Nectar collection

## What works (source-verified)

- `updateColony` computes `nectarFlow` from the catalog daily nectar flow, the forage index, the bloom bonus and the water stress `nectarFactor` (lines 1293-1315), so honey gain is weather-multiplied rather than flat.
- Colony health, population, queen state, winter ration and storage advance in `settleApiaryWinterAndStorage`; the nectar season is catalog-backed.
- Honey lots are produced by `harvestApiaryHoney` (evening-only, excludes contracted colonies) and graded by `honeyGrade`, then sold through the buyer channel gate.

## Gaps for an agent

- The nectar flow value is not published per colony before harvest; the agent sees a seasonal summary, not the day's gain (Low).
- `forageWeatherFactor` uses default 25 C when temperature is absent, which can overstate forage on a cold day if a caller forgets to pass weather (Low).

## Verdict

**Functional**: optimal days raise honey gain and bad days cut it.
