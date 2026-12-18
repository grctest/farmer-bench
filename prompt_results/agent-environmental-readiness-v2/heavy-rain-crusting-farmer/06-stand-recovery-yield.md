# Stage 6 - Stand recovery and yield effect

Design basis: `lat.md/crops.md#Yield and harvest`,
`lat.md/crop-operations.md#Valuation and moisture`.

## What works (source-verified)

- Crust loss reaches yield through one real channel: `crustEmergenceFactor`
  multiplies `physicalQuality` in the agronomy tick
  (`src/farmbench/engine/agronomy.ts` lines 1850-1853), which enters
  `dailyQuality` -> `cumulativeQuality`
  (`src/farmbench/engine/phenology.ts#dailyQualityProduct`), and
  `src/farmbench/engine/yield.ts#biologicalYield` folds the accumulated daily
  quality onto `yieldPotential`.
- Harvest settlement derives biological yield from
  `yieldPotentialPerAcre x cumulativeQuality`
  (`src/farmbench/engine/crop-completion-harvest.ts`, lines 676-688), so the
  crust penalty is priced once and carried into the harvested lot. Harvest
  completion data also echoes `crustLossPct`, `emergedPlantsPerAcre` and
  `replantRecommended` into its result (lines 1552-1560).
- A normal replant opens a fresh stand (`createCropStand`), so the second stand
  starts with a clean quality product instead of inheriting the first one's
  penalty.

## Correction to the previous audit

The previous stage 6 said the emergence loss "reduces the stand's population, and
the planting-fitness/population multipliers are part of `yieldPotential`". Only
the second half is true: `populationFactor` is set at planting and is **not**
updated by crust thinning (`crop-zones.ts` writes only `emergedPlantsPerAcre`
telemetry, and no engine code rewrites `populationFactor` from it - see the
`populationFactor` writers in `phenology.ts`, `crop-completion.ts` and
`emergency-response.ts`). The crust penalty is priced through quality, not
through the population multiplier.

## Gaps for an agent

- Attribution (L5): `src/farmbench/engine/observe-views.ts#harvestExplainView`
  (lines 3143-3327) has a `stand-quality` limiter from
  `1 - cumulativeQuality` but no `crust` limiter, even though
  `crustLossPct` lives on the stand. An agent cannot tell a crust-hit harvest
  from other quality stress in the observation.
- `emergedPlantsPerAcre` is telemetry only: it feeds the replant trigger and
  readouts, never yield or population. The roll action's "recovery"
  (`crop-operations.ts` lines 2196-2257) writes recovered emerged plants and a
  halved crust loss, but neither reaches yield or population - the roll's only
  settlement effect is the +/-2.5%/3% `yieldPotentialPerAcre` multiplier on the
  same patch (lines 2258-2263). See M5. Re-audit addition: the halved
  `crustRain48hMm` also re-arms `cropWeatherStress`'s new-event detector on the
  next agronomy pass (N2), so the roll's recovery can be overwritten by a fresh
  loss from the same storm.
- There is no persisted per-stand crust history beyond the last-loss stamps
  (`crustLastLossDay`, `crustLossCount`), so a mid-season post-mortem is limited.
- On the default zoned run the whole chain is bypassed: zone stands do not
  receive crust quality at all, and zone harvest settles zone
  `cumulativeQuality` (which never saw a crust hit) - see C1.

## Verdict

**Functional and consequential for whole-field stands**: the penalty is real,
settled once, and carried into harvest. Attribution and the roll-recovery path
are the weak points, and it does not run on zone stands.
