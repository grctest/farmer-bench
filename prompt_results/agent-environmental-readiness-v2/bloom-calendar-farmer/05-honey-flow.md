# Stage 5 - Honey flow

## What works (source-verified)

- `updateColony` computes daily nectar flow from the catalog daily flow, the forage index, the bloom bonus multiplier and colony water-stress nectar factor; honey accumulates in colony stores and is subject to winter ration/consumption settlement (`settleApiaryWinterAndStorage`).
- `apiaryBloomActive` gates the wildflower contribution, and the apiary season days set how long flow is possible.
- Honey grade/storage quality is settled with the lot.

## Gaps for an agent

- Because the calendar is ~59 days out of phase (stage 3), the wildflower flow is credited in the wrong part of the year, which can align it with the wrong crop stages and distort the season's honey (High consequence of stage 3).
- Daily nectar flow is not published per colony before harvest (Low).

## Verdict

**Functional mechanics with a phase error upstream.**
