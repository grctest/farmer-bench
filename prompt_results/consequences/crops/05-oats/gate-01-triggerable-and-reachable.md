# Gate 1 — Triggerable and reachable (oats)

A public plant, harvest, spray or store order, or a Night weather/storage pass, can reach each oats omission, delay, exposure and failure; helpers alone do not count.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `TOOL_REGISTRY` exposes plant/spray/fertilize/harvest/store verbs; `exportToolSchemas` publishes schemas. Plant orders accept `cropId` validated against `CROP_IDS`, which contains `oats`. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/catalog/schemas.ts#CROP_IDS` |
| Registration/availability predicate | `availableToolsForState` filters by phase/domain; field-work verbs are registered in `fieldWorkToolEntries` and stay visible whenever the field domain is active (standard opening `F-001`). No oats-specific hide predicate. | `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` |
| Handler | `plant_field` creates a work order; `isBoundWorkOrder` gates paid/bound status so the 2.5 bu/ac seed debit (bridged via `SEED_BUSHEL_CROP` oats→oats at 32 lb/bu) charges only for `active`/`reserved` orders, on plant and on replant. | `src/farmbench/tools/registry-work-order-planting.ts#isBoundWorkOrder`, `src/farmbench/catalog/seed-populations.ts#SEED_BUSHEL_CROP` |
| Engine mutation | Completion writes `cropStand` (`cropId oats`, GDD 4.4/29/1100, stage, plantDay) via `applyCropWorkOrderCompletion`; a frozen/late seedbed is committable free will through `seedPopulationForCrop`. | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop` |
| Scheduler/Night caller | `createSchedulerSystem` fires completion; nightly `createAgronomySystem` advances stand/soil/stress and `runTick` orders the systems; `dailyWeather` supplies frost/snow exposure. | `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`, `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/weather.ts#dailyWeather` |
| Persisted state | `F-001.cropStand` and `F-001.soil` mutate; `plantingWindowsForCrop` / `plantingWindowDeadlines` derive Mar 20–Apr 25 from the catalog. | `src/farmbench/tools/work-order-planning.ts#plantingWindowsForCrop`, `src/farmbench/tools/work-order-planning.ts#plantingWindowDeadlines` |
| Observation/alert | `outsideCatalogWindowWarning` is non-blocking with `enablingTool`; frost exposure is published through `plantingFrostStandFails` before binding where applicable. | `src/farmbench/tools/work-order-planning.ts#outsideCatalogWindowWarning`, `src/farmbench/tools/work-order-planning.ts#plantingFrostStandFails` |
| Recovery action | `replant:true` retriggers planting with the same 2.5 bu/ac debit; `replantTriggered` + `replantEconomics` price the second pass. | `src/farmbench/engine/timing-curves.ts#replantTriggered`, `src/farmbench/engine/timing-curves.ts#replantEconomics` |
| Buyer/disposal gate | Not reached at trigger time; sale later consumes the lot through `settledLotPriceCents`. | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Ledger/NAV settlement | Seed (bu/ac), N (60 lb/ac ref), fuel charge at order binding; `assertStateInvariants` validates at Night close; `computeNav` marks the growing stand. | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `src/farmbench/engine/scoring.ts#computeNav` |

Reachability notes: frozen seedbed plant near Mar 20, frost at boot, drought at boot, wet Jul harvest, never-harvest past Jul 25, nurse-crop use, and damp-bin entry with poor airflow are all committable through public orders. No seam requires a helper-only path.

Verdict: Fully functional
Evidence class: source-verified
