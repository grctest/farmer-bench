# Stage 3 - Stress

Does a dry colony lose health and nectar gain through the published stress factor while
forage is in dearth?

**Verdict: PARTIAL.** The nectar factor is real. The health loss is cancelled in practice.

## Nectar

`consumeColonyWater` returns `nectarFactor = 0.5` when the reserve is empty
(`COLONY_WATER_STRESS_NECTAR_FACTOR`, `src/farmbench/engine/bees.ts`, line 89). The tick
multiplies it into `nectarFlow` (line 1317), and `updateColony` turns nectar into honey
kilograms weighted by population and health (lines 436-441). Honey kilograms are valued in
NAV through the apiary sum (`src/farmbench/engine/scoring.ts`, lines 839-876) and graded
through `honeyGradeFromHiveState` (`src/farmbench/engine/apiary-quality.ts`, lines
691-709). So dehydration really halves honey gain.

## Health

The tick applies `water.healthLoss = 0.5` after `updateColony`
(`src/farmbench/engine/bees.ts`, lines 1342-1347). But `updateColony` itself recovers
`+1` health per tick whenever mite pressure is below `MITE_HEALTH_DEBIT_THRESHOLD`
(lines 450-455). Net change on a dehydrated colony with low mites is therefore +0.5 per
tick, and at full health it oscillates 100 -> 99.5 -> 100. The water health debit only
matters when mites are already above the threshold (then -0.5 mite -0.5 water = -1/tick).
This is HWS-01: the published `COLONY_WATER_STRESS_HEALTH_PER_TICK` is not a real net
health loss in the normal case.

## Dearth

`forageDearth` in the tick is `inNectarSeason && (droughtSeverity >= 0.6 ||
bloomMultiplier <= 0.3)` (lines 1287-1291), using `DROUGHT_DEARTH_SEVERITY = 0.6` (line 90).
After `FORAGE_DEARTH_GRACE_TICKS`, health falls by `FORAGE_DEARTH_HEALTH_PER_TICK *
(1 - bloomMultiplier)` and population by 0.1% per tick (lines 1331-1341). The dearth state
is persisted as `forageDearthTicks` and projected to the agent
(`apiaryObservationProjection`, `apiary-quality.ts`, lines 1226-1258). The water and dearth
debits stack, but the health leg of each is small compared with the nectar leg.

## Readout versus tick severity

The observation's `forageIndex` receives `droughtSeverityForState`
(`src/farmbench/engine/water-rights.ts`, lines 310-319), which returns the event's severity
magnitude, while the tick hard-codes 0.8 for any active drought event and 0.6 for a drought
regime (lines 1125-1135). The agent's displayed forage index can therefore be computed from
a different drought severity than the one that decides dearth (HWS-05).

## References

- Design intent: `lat.md/livestock-systems.md#Species-specific husbandry`,
  `lat.md/weather.md#Daily weather`.
- Source: `src/farmbench/engine/bees.ts#updateColony`,
  `src/farmbench/engine/bees.ts#consumeColonyWater`.
