# Stage 6 — Development pacing

**Verdict: Stage transitions are consequential, not cosmetic — but the stage/GDD number shown to the agent is the wrong accumulator.** GDD-driven stages change pollination, heat exposure, disease susceptibility and harvest quality through real state mutation.

## Design intent

`lat.md/crops.md#Crop development` says each day's stress folds into a persistent daily quality product; `lat.md/crops.md#Yield and harvest` says biological yield derives from `yieldPotentialPerAcre × cumulativeQuality` at settlement.

## Traced caller chain

`phenology.ts#advanceCropStandTick:601-669` → `stageForGdd(gddAccrued, gddTarget)` (`:621-626`) → `agronomy.ts:899-910` gates pollination on `stage === 'flowering'`, `:1310-1324` gates flowering heat, `:1172-1179` feeds disease pressure, → `phenology.ts#dailyQualityProduct:673-711` → `crop-completion.ts:1521-1539,1662-1666` → harvest lot value.

## What works (source-verified)

- `STAGE_GDD_FRACTIONS` (`phenology.ts:113-122`) opens flowering at 0.5 and mature at 0.95 of the target; `stageForGdd` (`:432-447`) is used by the live tick and by crop valuation (`crop-valuation.ts:48,53-56`).
- Flowering stage gates pollination (`agronomy.ts:899-910`), flowering-heat factor (`:1310-1324`) and heat-kill (`:1404-1415`), so stage timing changes cash, not just a label.
- `predictedFloweringDay` is recomputed on every tick (`phenology.ts:612-615`) and published (`observe-views.ts:2026-2028`).

## What is broken / missing for an AI agent (source-verified)

- `FieldObservation.gddAccrued` is `field.gddAccrued` (`observe-views.ts:1619`), incremented even on bare fields (`agronomy.ts:941-944,1059`); the stage-driving `stand.gddAccrued` advances separately (`phenology.ts:601`). After a bare or replanted field the agent's progress estimate can be far off.
- `dailyGrowthSufficiency` is the `min` of six quality categories (`phenology.ts:862-873`), so one weak channel caps biomass accrual — consequential, but not visible as a separate light/thermal signal.
- `advanceStandDay` and `advanceStandDayWithClimate` (`phenology.ts:533-554,1018-1068`) are not called by the live season (source scan); future wiring could target the wrong entry point.

## How to fix

Publish `standGddAccrued` and `gddFraction` in `FieldObservation` and either stop incrementing the bare-field accumulator or rename it to `fieldThermalAccrued`. Keep all stage gates on `stand.gddAccrued`. Route or delete the two uncalled `advanceStandDay*` helpers, and remove the stale `agronomy.ts.new` duplicate so stage logic has one authority.
