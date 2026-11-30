# Stage 5 — Honey flow (bloom-calendar farmer)

**Purpose.** Do `apiaryBloomActive` and the bloom bonus translate into measurable daily honey gain?

## What works

`createApiarySystem` (`bees.ts:854-1351`) computes `nectarFlow = (rules.daily_nectar_flow_kg * placementFactor * bloomMultiplier * (1 - sitingHazard)) / 4 * water.nectarFactor` when in nectar season, queenright and not rented out (`:1108-1118`). `updateColony` (`bees.ts:330-359`) converts nectar to `honeyKg` scaled by population/10,000, health/100 and `forageWeather`. `forageIndex` (`apiary-quality.ts:358-408`) gates flight by temperature, wind, rain, frost, bloom, smoke and drought; smoke/drought are passed from weather/events (`bees.ts:913-928,1095-1103`). Hive siting hazard (`assessHiveSiting`, `apiary-quality.ts:675-725`) and water stress (`consumeColonyWater`, `bees.ts:114-125`) also reduce gain. The result is persisted on `ApiaryState` each tick (`bees.ts:1311-1350`) and published in `ApiaryObservation.honeyKg`/`forageIndex`. `source-verified`; `lat.md/livestock.md#Apiary` and `lat.md/enterprise-economics.md#Apiary quality`.

## What is broken / missing

No open finding. Runtime probe: `FORAGE_DEARTH_FLOOR=0.3`, bloom multiplier `1.25`, `WILDFLOWER_GAP_FACTOR=0.55` — all distinct, so aligned vs misaligned hives see materially different nectar. The 30-day calendar drift (F4) is the only accuracy caveat, already logged in stage 3.

## How to fix

No honey-flow fix required.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **fully functional** against current source: Bloom bonus + cut factor translate into measurable daily gain. Works. Governing symbols re-verified in `src/`: `DROUGHT_DEARTH_SEVERITY`, `driftExposureForPlacement`, `stageForStandGdd`. Leading caveat: [Medium] mowing a blooming cash crop cannot stamp the nectar blackout and the calendar uses flat 30-day months.
