# Stage 3 — Stress

Question: does a dry colony lose health and nectar gain through the published stress factor while
forage is in dearth?

**Answer: yes — a dry draw halves nectar and costs 0.5 health/tick, and drought-driven dearth
adds its own 0.25 health/tick after a 28-tick grace — but the stress is a one-tick cliff and the
stacking is undocumented.**

Design intent (`lat.md`): `lat.md/livestock.md#Apiary` documents the shared apiary gates
(`FORAGE_DEARTH_GRACE_TICKS = 28`, `FORAGE_DEARTH_HEALTH_PER_TICK = 0.25`,
`apiary-gates.ts:26,29`), and `lat.md/enterprise-economics.md#Apiary quality` documents
`forageIndex`'s dearth floor (`FORAGE_DEARTH_FLOOR = 0.3`, `apiary-quality.ts:40`). It does not
document water stress; the live constants are in `bees.ts`.

## What works

- **source-verified** `bees.ts#consumeColonyWater` (128–138) returns
  `nectarFactor = COLONY_WATER_STRESS_NECTAR_FACTOR` and
  `healthLoss = COLONY_WATER_STRESS_HEALTH_PER_TICK` when `drawn < 1`, otherwise 1 and 0. The
  constants are exported at `bees.ts:93` (0.5) and `bees.ts:95` (0.5).
- **source-verified** the tick applies both: `bees.ts:1303` multiplies `nectarFlow` by
  `water.nectarFactor` (so honey gain halves when dry), and `bees.ts:1339–1343` subtracts
  `water.healthLoss` from `healthPct` (clamped at 0). Health feeds `updateColony`'s honey gain
  (`bees.ts:418–423`) and the daily `valueCents` recompute (`bees.ts:1550–1556`).
- **source-verified** dearth is drought-aware: `DROUGHT_DEARTH_SEVERITY = 0.6` (`bees.ts:96`) is
  compared with tick drought severity (`bees.ts:1111–1121`: 0.8 event, 0.6 regime, up to 0.7
  dry streak) or a bloom floor (`bloomMultiplier <= FORAGE_DEARTH_FLOOR`) at
  `bees.ts:1273–1279`. `forageDearthTicks` increments under dearth and resets otherwise.
- **source-verified** after 28 dearth ticks the colony also loses
  `FORAGE_DEARTH_HEALTH_PER_TICK × (1 - bloomMultiplier)` health and ~0.1% population
  (`bees.ts:1328–1337`); the projection's `forageDearth` flag uses the same grace
  (`apiary-quality.ts:1082,1308`).
- **source-verified** the stress and dearth reach the agent's view: `waterStressed` on all apiary
  readouts (`foundation.ts:872`, `observe-views.ts:4444`, `apiary-quality.ts:1306`) and the water
  alert with enabling tool (`bees.ts:863–871`).

## Gaps

- **source-verified — [Low]** one-tick cliff: `stressed = drawn < 1` (`bees.ts:131`). A colony at
  0.99 L is fully healthy; at 0 L it takes the full 0.5 health and 0.5 nectar penalty, with no
  graduated response to the shortfall fraction (F8).
- **source-verified** water and dearth debits are independent and stack on a dry dearth day
  (`bees.ts:1328–1344`); neither the docs nor the alert explains that a dry dearth day costs
  both, so an agent cannot price the combined loss (F8).
- **source-verified** there is no recovery bonus for a full tank beyond avoiding the loss, so the
  only upside of watering is avoided damage (consistent with the lens, but worth stating).
- **source-verified** stress touches honey *quantity*, not grade: the honey-grade adjustment in
  NAV (`scoring.ts:662–668`) reads `colony.honeyGrade`, which water does not change (see
  `05-profit.md`).

## Fix

- `src/farmbench/engine/bees.ts#consumeColonyWater`: return `requiredL` and a
  `shortfallFraction = 1 - drawn / requiredL`, then set
  `nectarFactor = 1 - (1 - COLONY_WATER_STRESS_NECTAR_FACTOR) * shortfallFraction` and scale
  `healthLoss` the same way, so a partial refill has partial value.
- `lat.md/livestock.md#Apiary`: document that water stress (`COLONY_WATER_STRESS_*`) and forage
  dearth (`FORAGE_DEARTH_HEALTH_PER_TICK`) are additive, and that `forageIndex`'s
  `FORAGE_DEARTH_FLOOR` is 0.3.

## Resolved since prior audit

Confirmed here: the stress factor is applied to both nectar and health from the live colony tick,
`waterStressed` is published, and dearth classification responds to drought severity. The
earlier missing-stress-factor and non-drought-aware-dearth seams are resolved.

Evidence: **source-verified**; no runtime probe or test executed.
