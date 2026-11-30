# Gate 1 — Triggerable and reachable (soybean)

A public plant/harvest/spray/store order or Night path reaches each soybean omission, including the food-grade/IP gates; helpers alone do not count.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `TOOL_REGISTRY` / `exportToolSchemas` publish plant, spray, harvest, store and specialty-contract verbs; `CROP_IDS` contains `soybean`; specialty tools expose `ip_soybean`/`high_oleic_soybean` programmes. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/catalog/schemas.ts#CROP_IDS`, `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` |
| Registration/availability predicate | `availableToolsForState` keeps field verbs visible on `F-001`; specialty market tools register in the markets group. | `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`, `src/farmbench/tools/registry/markets-specialty.ts#specialtyMarketToolEntries` |
| Handler | `plant_field` creates the order and `isBoundWorkOrder` gates seed charge; `applyCropWorkOrderCompletion` settles plant/spray/harvest; a flowering insecticide order is accepted but flagged by `bloomSprayHiveRisk`. | `src/farmbench/tools/registry-work-order-planting.ts#isBoundWorkOrder`, `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, `src/farmbench/engine/bees.ts#bloomSprayHiveRisk` |
| Engine mutation | Completion writes `cropStand.cropId = soybean` (GDD target 1200, plant day); `pollinationFactor` enters daily quality; harvest banks the 40 lb/ac credit and mints a graded lot. | `src/farmbench/engine/phenology.ts#createCropStand`, `src/farmbench/engine/bees.ts#pollinationFactor`, `src/farmbench/engine/crop-completion-harvest.ts` |
| Scheduler/Night caller | Scheduler fires completion; `createAgronomySystem` advances stand/soil/pest; `dailyWeather` supplies pod-fill water and late-autumn moisture. | `src/farmbench/engine/scheduler/index.ts`, `src/farmbench/engine/agronomy.ts#createAgronomySystem`, `src/farmbench/engine/weather.ts#dailyWeather` |
| Persisted state | Reachable omissions: late plant near Jun 25 + frost at R2, combine too fast, bloom spray with adjacent hives, no harvest past Nov 15, damp bin, fake food-grade claim. | `src/farmbench/tools/work-order-planning.ts#plantingWindowsForCrop`, `src/farmbench/tools/work-order-planning.ts#plantingFrostStandFails` |
| Observation/alert | `outsideCatalogWindowWarning`, `predictedFloweringDayFor`, `pollinationSensitivity`-driven hive alerts and `grainStorageRiskReadout` disclose risk. | `src/farmbench/tools/work-order-planning.ts#outsideCatalogWindowWarning`, `src/farmbench/engine/bees.ts#pollinationSensitivity`, `src/farmbench/engine/drying.ts#grainStorageRiskReadout` |
| Recovery action | `replantTriggered`/`replantEconomics`, corrective spray, drying/aeration and IP document filing are public. | `src/farmbench/engine/timing-curves.ts#replantTriggered`, `src/farmbench/engine/timing-curves.ts#replantEconomics` |
| Buyer/disposal gate | Specialty settlement requires `specialtyIdentityGates` and `offTypeToleranceMet`; commodity sale uses `settledLotPriceCents`. | `src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates`, `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Ledger/NAV settlement | Seed/input cost posts at binding; `growingCropValueCents` marks the stand; `assertStateInvariants` validates on Night close. | `src/farmbench/engine/crop-valuation.ts#growingCropValueCents`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |

Reachability verdict: all claimed omissions are public-order or Night-reachable, including the food-grade document gates; no path relies solely on a helper.

Verdict: Fully functional
Evidence class: source-verified
