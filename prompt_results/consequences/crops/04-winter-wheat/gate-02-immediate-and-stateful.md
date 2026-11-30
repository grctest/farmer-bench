# Gate 02 — Immediate and stateful — winter_wheat

Gate statement: the first wheat damage from any trigger mutates persisted stand, vernalization, field, pest, work-order, or lot (grain and straw) state.

| Trace item | Evidence |
|---|---|
| Public tool/action + schema | Late autumn `plant_field`; warm-autumn exposure; missed Feekes spray; damp bin intake |
| Registration/availability predicate | `src/farmbench/tools/registry.ts#availableToolsForState`; autumn window check |
| Handler | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| Engine mutation | Un-vernalized stage hold (`src/farmbench/engine/phenology.ts#vernalizationSatisfied` gates `stageForStandGdd`); winterkill stand loss (`#frostKillFactor`); blight/DON pressure (`src/farmbench/engine/pests.ts#advancePestPressure`); N uptake (`src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`) |
| Scheduler/Night caller | `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/phenology.ts#advanceStandDayWithClimate` |
| Persisted state | Stand stage held at `vegetative`, `vernalizationHours`, winterkill loss, `blightPressure`/DON risk, grain + straw lot grade/moisture |
| Observation/alert | `src/farmbench/engine/observe.ts#buildObservation` vernalization/winterkill readouts |
| Recovery action | Replant, Feekes spray, drying — bound to field/lot ids |
| Buyer/disposal gate | Sprout/DON-suspect lots price from persisted truth (`src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`) |
| Ledger/NAV settlement | Autumn seed/work costs post year one; NAV carries the stand asset |

Verdict: Pass
Evidence class: source-verified.
