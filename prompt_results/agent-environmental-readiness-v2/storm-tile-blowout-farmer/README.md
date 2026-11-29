# Storm-tile-blowout farmer — agentic readiness audit (v2, current-source re-run)

## Verdict

**The core drainage-resilience loop is live; one previously reported gap is now resolved and four remain.** Storm-conditioned blowout probability is real (runtime-probed dry 0.0219 vs storm 0.1232), a blowout throttles effective drainage ~10×, the nightly agronomy loop emits a `TILE_BLOWOUT` notice and queues a `repair_tile` order, and the tool restores capacity at a posted cost. Sediment loss now **settles** through the nightly soil-fertility debit (`agronomy.ts:991-1021`) — previously reported as unpriced, now resolved. Remaining gaps: the committed profit lens still prices soil N/P/K, a direct repair can charge twice, blowout clears the outlet setting and repair never restores `waterwayCondition`, and the nightly roll ignores tile age / repeats identical rolls on multiple ticks.

Evidence labels: **source-verified** (direct reads of current `src/` and `lat.md`), **runtime-probed** (read-only Node TS-strip calls this pass), **committed-artifact** (lens registrations / reference JSON). No live provider; nothing outside the 8 assigned folders modified.

## Lens

Storm-driven tile blowouts and erosion only: do storms cause real capacity loss, repair orders and settled sediment, or only advisory notices? Out of scope: nutrient recommendations, pest control and marketing except where a drainage decision directly changes them.

## Design docs read first

`lat.md/land-water.md`, `lat.md/weather.md`, `lat.md/crops.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, root `README.md`.

## Key source symbols (source-verified)

- `tile-drainage.ts#tileBlowoutProbability` (`:458`), `#stormTileBlowoutProbability` (`:510-549`, cap 0.95 at `:548`), `#applyTileBlowout` (`:562-578`), `#repairTileBlowout` (`:581-589`), `#effectiveDrainageCoefficientMmPerDay` (`:178-193`), `#waterwaySedimentLossKgHa` (`:608-626`), `#waterwaySedimentLossForField` (`:633-648`).
- `agronomy-field-weather.ts:139-152` rolls blowout nightly; `:156-169` emits the notice; `:182-195` queues `repair_tile` with `repairCostCents`.
- `agronomy.ts:991-1017` folds waterway sediment into `erosionLossKgHa` and debits soil; `:1021` writes `soil: erodedSoil` back to state.
- `tools/registry/infrastructure.ts#repair_tile` (`:885-943`); `crop-interventions.ts#applyTileRepairCompletion` (`:157-211`); `observe-views.ts:2252` publishes sediment.
- `runner/lifecycle-drivers-environmental.ts:964` registers `storm-tile-blowout-farmer` as `soilLens(... 'soil.N/P/K' ...)`; `scenario-library.ts:795` defaults `days` to 1, `:832-838` omits it.

## Stage documents

1. [Orientation](stage-1-orientation.md) · 2. [Storm signal](stage-2-storm-signal.md) · 3. [Blowout](stage-3-blowout.md) · 4. [Repair](stage-4-repair.md) · 5. [Nightly wiring](stage-5-nightly-wiring.md) · 6. [Sediment](stage-6-sediment.md) · 7. [Profit](stage-7-profit.md)

## Finding count: 4 (1 High, 1 Medium-High, 1 Medium, 1 Low); 1 resolved this pass

1. **High** — profit lens prices soil fertility, not blowout (`lifecycle-drivers-environmental.ts:964`; `scenario-library.ts:795`).
2. **Medium-High** — direct repair can charge twice via the queued work order (`infrastructure.ts:885-943`; `crop-interventions.ts:157-211`).
3. **Medium** — blowout clears `outletBlocked` and repair leaves `waterwayCondition` degraded (`tile-drainage.ts:572,574,581-589`; runtime-probed).
4. **Low** — nightly roll omits `yearsSinceInstall` and repeats identical rolls across ticks (`agronomy-field-weather.ts:139-152`).
5. **RESOLVED** — sediment loss now settles via the nightly soil debit (`agronomy.ts:991-1021`; runtime-probed 72→148 kg/ha as waterway degrades).

Full ranking and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).
