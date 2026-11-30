# Gate 1 — Triggerable and reachable (corn_early)

A public plant/harvest/spray/store order or Night path reaches each `corn_early` omission; a catalog alias alone does not substitute for a live call.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `TOOL_REGISTRY` / `exportToolSchemas` expose plant, spray, harvest and store verbs with a `cropId` validated by `CROP_IDS`, which includes `corn_early`. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/catalog/schemas.ts#CROP_IDS` |
| Registration/availability predicate | `availableToolsForState` keeps field verbs visible on `F-001`; the early hybrid has no separate hide predicate, only the catalog identity. | `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` |
| Handler | `plant_field` creates a work order for `cropId: corn_early`; `isBoundWorkOrder` gates seed charge; `resolveVarietyTraits` accepts SKU `corn_early_95rm` by aliasing to `corn` only for catalog row lookup. | `src/farmbench/tools/registry-work-order-planting.ts#isBoundWorkOrder`, `src/farmbench/engine/crop-completion.ts#resolveVarietyTraits`, `src/farmbench/engine/varieties.ts#varietiesForCrop` |
| Engine mutation | Completion writes `cropStand.cropId = corn_early`, GDD target 1250, plant day; `buildStartingState` excludes `corn_early` from market base-price seeding, confirming distinct identity at setup. | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, `src/farmbench/engine/scenario.ts#buildStartingState` |
| Scheduler/Night caller | Scheduler completes orders; `createAgronomySystem` advances the stand; `dailyWeather`/`fieldWeatherProfileForField` supply frost-pocket exposure (advisory under `standard`). | `src/farmbench/engine/scheduler/index.ts`, `src/farmbench/engine/agronomy.ts#createAgronomySystem`, `src/farmbench/engine/weather.ts#dailyWeather` |
| Persisted state | An early plant of May 25, a frost at V5–VT, an unmanaged 0.55 disease resistance event, no harvest by Oct 15 and a damp bin are all committable and persisted on the field/lot. | `src/farmbench/tools/work-order-planning.ts#plantingWindowsForCrop`, `src/farmbench/tools/work-order-planning.ts#plantingFrostStandFails` |
| Observation/alert | `outsideCatalogWindowWarning` uses the hybrid's Apr 10–May 25 window; `predictedFloweringDayFor` gives an earlier flowering date for heat/frost planning. | `src/farmbench/tools/work-order-planning.ts#outsideCatalogWindowWarning`, `src/farmbench/engine/phenology.ts#predictedFloweringDayFor` |
| Recovery action | `replantTriggered`/`replantEconomics` price a second pass; the hybrid's cheaper seed (9,408¢/ac) is charged through the same bound-order path. | `src/farmbench/engine/timing-curves.ts#replantTriggered`, `src/farmbench/engine/timing-curves.ts#replantEconomics` |
| Buyer/disposal gate | `marketCrop` aliases the hybrid to `corn` for price only; `ip_corn` programme requires identity documents and an off-type sample. | `src/farmbench/engine/markets.ts#marketCrop`, `src/farmbench/engine/specialty-contracts.ts#isApprovedSeedSku` |
| Ledger/NAV settlement | Seed and inputs post at binding; `growingCropValueCents` marks the standing hybrid; `assertStateInvariants` validates on Night close. | `src/farmbench/engine/crop-valuation.ts#growingCropValueCents`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |

Reachability verdict: every claimed omission is reachable through a public order or nightly pass. The alias to `corn` for SKU lookup and market price does not erase `cropStand.cropId`, which remains `corn_early` at completion.

Verdict: Fully functional
Evidence class: source-verified
