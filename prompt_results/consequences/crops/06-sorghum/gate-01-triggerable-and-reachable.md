# Gate 1 — Triggerable and reachable (sorghum)

A public plant, harvest, spray or store order, or a Night weather/storage pass, can reach each sorghum omission including the frost-tail and explicit-fallback drought cases.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `TOOL_REGISTRY` exposes plant/spray/fertilize/harvest/store verbs; `exportToolSchemas` publishes schemas. Plant orders accept `cropId` validated against `CROP_IDS`, which contains `sorghum`. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/catalog/schemas.ts#CROP_IDS` |
| Registration/availability predicate | `availableToolsForState` filters by phase/domain; field-work verbs are registered in `fieldWorkToolEntries` and stay visible whenever the field domain is active (standard opening `F-001`). No sorghum-specific hide predicate. | `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` |
| Handler | `plant_field` creates a work order; `isBoundWorkOrder` gates paid/bound status. A Jul 5 late plant and a pre-maturity frost exposure are committable; warnings are advisory. | `src/farmbench/tools/registry-work-order-planting.ts#isBoundWorkOrder`, `src/farmbench/tools/work-order-planning.ts#outsideCatalogWindowWarning`, `src/farmbench/tools/work-order-planning.ts#plantingFrostStandFails` |
| Engine mutation | Completion writes `cropStand` (`cropId sorghum`, GDD 10/38/1300, stage, plantDay) via `applyCropWorkOrderCompletion`; drought response resolves through `waterStressCropIdFor` → `sorghum` (explicit 0.65), not a missing-entry fallback. | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, `src/farmbench/engine/yield.ts#waterStressCropIdFor` |
| Scheduler/Night caller | `createSchedulerSystem` fires completion; nightly agronomy advances stand/soil/stress and `runTick` orders the systems; `dailyWeather` + `fieldWeatherProfileForField` supply hot/dry and frost-tail exposure. | `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`, `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/weather.ts#dailyWeather` |
| Persisted state | `F-001.cropStand` and `F-001.soil` mutate; `plantingWindowsForCrop` / `plantingWindowDeadlines` derive May 15–Jul 5 from the catalog. | `src/farmbench/tools/work-order-planning.ts#plantingWindowsForCrop`, `src/farmbench/tools/work-order-planning.ts#plantingWindowDeadlines` |
| Observation/alert | `outsideCatalogWindowWarning` is non-blocking with `enablingTool`; frost-tail risk is published through `plantingFrostStandFails` before binding where applicable. | `src/farmbench/tools/work-order-planning.ts#outsideCatalogWindowWarning`, `src/farmbench/tools/work-order-planning.ts#plantingFrostStandFails` |
| Recovery action | `replant:true` retriggers planting; `replantTriggered` + `replantEconomics` price the second pass (only inside the May 15–Jul 5 window logic). | `src/farmbench/engine/timing-curves.ts#replantTriggered`, `src/farmbench/engine/timing-curves.ts#replantEconomics` |
| Buyer/disposal gate | Not reached at trigger time; sale later consumes the lot through `settledLotPriceCents` at the 450¢/bu reference. | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Ledger/NAV settlement | Seed (70k/ac), N (100 lb/ac ref), fuel charge at order binding; `assertStateInvariants` validates at Night close; `computeNav` marks the growing stand. | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `src/farmbench/engine/scoring.ts#computeNav` |

Reachability notes: Jul 5 planting, boot-stage drought (explicit Ky 0.65 path), heat above 38 °C, wet Oct harvest, never-harvest past Oct 31, and damp-bin entry are all committable through public orders. No seam requires a helper-only path.

Verdict: Fully functional
Evidence class: source-verified
