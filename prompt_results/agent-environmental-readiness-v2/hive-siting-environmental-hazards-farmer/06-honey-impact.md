# Stage 6 — Honey impact

Question: do lethal siting hazards reduce colony strength, honey gain and saleable honey?

## What works

- **source-verified** in `src/farmbench/engine/bees.ts#createApiarySystem` the siting hazard
  cuts nectar flow `(1 - sitingHazard)` (`:1294-1304`) and forage weather
  `forageWeather * (1 - sitingHazard)` (`:1325`), which feed `updateColony`'s honey gain
  (`:418-423`). A stock-route site at close range loses up to 25%, water-point 20%,
  sprayer-adjacent 15%.
- **source-verified** the same tick subtracts `colonyHealthPerDay / 4` health
  (`:1352-1364`), accumulates herd health pressure (`:1365-1367`), and multiplies the
  colony's book `valueCents` by `(1 - sitingHazard)` (`:1550-1556`).
- **source-verified** lower health lowers honey grade through
  `honeyGradeFromHiveState` (`apiary-quality.ts:743-761`, health penalty below 70) and
  raises winter risk through `deriveWinterRisk` (`bees.ts`; published by
  `get_apiary_quality`, `foundation.ts:864`).
- **source-verified** honey is a real inventory lot: `harvestApiaryHoney` is evening-only,
  excludes colonies rented to pollination, and `honeyTradeBlocked` gates every honey
  outlet (`lat.md/livestock.md#Apiary`, `registry-apiary-harvest.ts`); extraction labour is
  state-derived (`apiary-quality.ts:250-282`).

## What is broken or missing

- **source-verified** the declared colony-health cost is largely cancelled by base
  recovery: `updateColony` heals `+1` health per tick whenever mite level ≤ 0.5 and health
  < 100 (`bees.ts:432-438`), and the siting debit applied afterwards is only `0.375`/tick
  for stock/water (`1.5/4`) and `0.09375`/tick for sprayer (`0.375/4`). At a stock-route
  site with low mites the net is `+0.625` health/tick (`+2.5`/day), so the hazard only
  actually costs health at the 100 cap. The published `colonyHealthPerDay: 1.5` is not
  what settles. The existing test acknowledges this ("base recovery lifts both",
  `tests/unit/engine/apiary-hive-management.test.ts:197`).
- **source-verified** no readout attributes honey loss to siting. The colony carries
  `sitingHazardFactor` but no loss counter, and `get_apiary_quality` reports only the
  factor. An agent cannot tell whether a low harvest was siting, weather, mites or water.
- **source-verified** `sitingHazardFactor` and `driftExposureFactor` are persisted on the
  apiary entry (`bees.ts:1535-1536`) but are absent from `assertApiaryDepth`'s bounds
  (`src/farmbench/engine/state/invariants-livestock.ts:566-624`), so a corrupted 0..1
  value would not be rejected.

## Fix

- `src/farmbench/engine/bees.ts#updateColony`: apply the siting debit inside the same
  health expression (or before recovery) so it cannot be out-healed, or raise the debit
  above the recovery. Add a test asserting net health **falls** per day at a stock-route
  site.
- Accumulate a per-colony `sitingHoneyLossKg` counter in `createApiarySystem` and publish
  it in the `get_apiary_quality` projection so the loss is attributable.
- Bound `sitingHazardFactor`/`driftExposureFactor` to 0..1 in
  `invariants-livestock.ts#assertApiaryDepth`.
