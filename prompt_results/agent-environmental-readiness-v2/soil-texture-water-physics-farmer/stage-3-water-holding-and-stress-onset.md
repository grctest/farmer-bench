# Stage 3 — Water holding and stress onset

**Verdict: FUNCTIONAL — available water between field capacity and wilting point drives real stress.**

- `src/farmbench/engine/soil.ts#plantAvailableWaterFraction` (`:334-338`) defines 0 at wilting point and 1 at field capacity; `#waterStress` (`:620-627`) is `1 − fraction`. `updateSoilWithFlux` clamps water to `[wiltingPointMm, fieldCapacityMm]` after drainage/ET (`:532-538`).
- The **live** yield channel is stage-weighted ET deficit: `src/farmbench/engine/yield.ts#WATER_STRESS_KY` (`:190-`) and `#etDeficitYieldFactor` (`:293-315`), consumed at `src/farmbench/engine/agronomy.ts:1432-1435` and folded into `physicalQuality`/`cumulativeQuality`. `lat.md/crops.md#Yield and harvest` explicitly marks `waterStressFactor` and legacy `soil.ts#waterStress` as advisory; the latter is only read for `legacyWaterQuality` (`agronomy.ts:1435`), automation moisture (`automation.ts:409`) and a spatial cell tick.
- Waterlogging uses dynamic WFPS (`soil.ts#waterFilledPoreSpace:351-364`) on the reachable 0.55-0.8 band (`yield.ts#WATERLOGGING_ONSET_WFPS/FULL_WFPS:131-132`) at `agronomy.ts:1241-1255`.

Design intent: `lat.md/crops.md#Crop development` ("GDD accrues only while the seedbed is trafficable"), `#Yield and harvest`.
