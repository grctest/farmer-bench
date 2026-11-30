# Gate 2 — Immediate and stateful (winter wheat)

The first material winter-wheat effect changes persisted stand, vernalization, field/pest, work-order or grain/straw lot state.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Autumn `plant_field` for `winter_wheat` (Aug 25–Oct 5) binds seed/field-work orders through the registry schemas. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/catalog/schemas.ts#CROP_IDS` |
| Registration/availability predicate | Bound-order gate `isBoundWorkOrder` ensures only `active`/`reserved` orders mutate state. | `src/farmbench/tools/registry-work-order-planting.ts#isBoundWorkOrder` |
| Handler | Plant completion handler writes the stand; spray completion writes residue/`infectionPressure` via the pest path. | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, `src/farmbench/engine/pests.ts#advancePestPressure` |
| Engine mutation | `createCropStand` seeds `vernalizationIncluded=true`, `vernalizationHours=0`; `advanceStandDayWithClimate` accrues chill and GDD; `stageForStandGdd` holds un-vernalized stands at `vegetative` even when GDD would allow flowering. | `src/farmbench/engine/phenology.ts#createCropStand`, `src/farmbench/engine/phenology.ts#advanceStandDayWithClimate`, `src/farmbench/engine/phenology.ts#stageForStandGdd` |
| Scheduler/Night caller | Nightly agronomy + `runTick` advance chill/GDD; `diseaseInfectionPressure` writes blight/DON pressure after a missed Feekes spray in a wet window. | `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/pests.ts#diseaseInfectionPressure` |
| Persisted state | `F-001.cropStand.vernalizationHours`, stage, GDD, `soil`, and `infectionPressure` persist; grain + straw lots appear only at harvest via `harvestToInventory` (`L-<order.id>` grain, `L-<order.id>-STRAW` straw). | `src/farmbench/engine/phenology.ts#vernalizationSatisfied`, `src/farmbench/engine/harvest.ts#harvestToInventory` |
| Observation/alert | Stand stage and chill fraction are observable (`vernalizationProgress`) before winter; no lot exists to observe until harvest. | `src/farmbench/engine/phenology.ts#vernalizationProgress`, `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Autumn replant rewrites the stand (new `cropStand`, new chill clock); Feekes-timed spray writes protective residue. | `src/farmbench/engine/timing-curves.ts#replantTriggered`, `src/farmbench/engine/pests.ts#advancePestPressure` |
| Buyer/disposal gate | No lot at trigger time; later sale reads persisted grade/moisture/DON truth, never the order label. | `src/farmbench/engine/drying.ts#effectiveGradeForLot` |
| Ledger/NAV settlement | Seed/N/field-work post once per bound order; `computeNav` revalues the growing stand. | `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Fully functional
Evidence class: source-verified
