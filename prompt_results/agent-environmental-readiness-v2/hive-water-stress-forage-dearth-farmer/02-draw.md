# Stage 2 — Draw

Question: does `consumeColonyWater` debit the documented litres per tick from persisted colony
state?

**Answer: yes — 1 L/tick is debited from persisted `colony.waterL` four times a day — but the draw
is flat and the default reserve is implicit.**

Design intent (`lat.md`): `lat.md/livestock.md#Apiary` describes colony ration/winter storage
(`winterFeedRationKg`, the winter ration and honey storage subsection) but does not document a
separate water draw. The live contract is in source: `bees.ts#consumeColonyWater`.

## What works

- **source-verified** `src/farmbench/engine/bees.ts#consumeColonyWater` (lines 128–138):
  `reserve = colony.waterL ?? COLONY_WATER_DEFAULT_L`,
  `drawn = Math.min(Math.max(0, reserve), COLONY_WATER_L_PER_TICK)`, and it returns the
  post-draw `waterL`, `nectarFactor`, `healthLoss` and `stressed`. Constants are exported at
  `bees.ts:89` (`COLONY_WATER_L_PER_TICK = 1`) and `bees.ts:91` (`COLONY_WATER_DEFAULT_L = 4`).
- **source-verified** the draw is in the live colony tick, not an advisory helper:
  `bees.ts:1290` calls it for every apiary entry and `bees.ts:1291–1293` writes `waterL` into
  `updateColony`. `updateColony` returns `{ ...colony, population, honeyKg, miteLevel, healthPct }`
  (`bees.ts:438`), so `waterL` survives and is persisted on the apiary entry
  (`bees.ts:1518–1520`).
- **source-verified** it runs once per tick, four ticks per day (`PHASES_PER_DAY` is imported at
  `bees.ts:9`), so the default is 4 L/day; there is no night-only or day-only skip.
- **source-verified** a colony whose `waterL` was never recorded gets the 4 L default rather than
  failing or NaNs — relevant because `manageBeesCore` `establish` creates colonies without a
  `waterL` field (`tools/livestock/registry-livestock-bees.ts:303–310`) and `scenario.ts:790`
  opens with `apiary: []`.

## Gaps

- **source-verified — [Medium-High]** the draw is a flat 1 L/tick. `consumeColonyWater` takes no
  weather, drought or population argument, and the call site (`bees.ts:1290`) passes none even
  though `wx`, `droughtSeverity` and `colony.population` are in scope. A large colony in a heat
  wave drinks the same as a small one on a cool day; drought affects nectar (`forageIndex`) but
  never water demand. This is the prompt's stated remaining caveat (F1 in
  `findings-and-fixes.md`).
- **source-verified — [Low]** the implicit 4 L reserve means a newly established, never-watered
  colony is silently "half full" with no stocking decision and no cost (F7).
- **source-verified** no projected days-of-water or required-litres field accompanies the draw
  in the readout (see `01-orientation.md`, F6).

## Fix

- `src/farmbench/engine/bees.ts#consumeColonyWater`: accept a context
  `{ tMaxC, droughtSeverity }` and scale litres by `population / 10000` and a bounded
  heat/drought factor; pass `wx.tMaxC` and `droughtSeverity` from `bees.ts:1290`. Return
  `requiredL` alongside `waterL` so stress can be a fraction (see `03-stress.md`).
- `src/farmbench/tools/livestock/registry-livestock-bees.ts:303–310` (`establish`): stamp
  `waterL: 0` explicitly, or publish `waterLSource: 'implicit-default' | 'recorded'` from
  `colonyWaterObservation` so the agent can distinguish stocked from default reserve.

## Resolved since prior audit

Confirmed here: the reserve is consumed by the Night/daily colony tick and persisted, not merely
displayed; the 1 L/tick debit, the 4 L default and the stress result are all wired into honey and
health (`bees.ts:1290–1344`). The suspected "displayed but not consumed" seam is resolved.

Evidence: **source-verified**; no runtime probe or test executed.
