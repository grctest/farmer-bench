# Gate 1 — Triggerable and reachable (winter wheat)

A public plant, spray, harvest or store work order, or a Night weather/storage pass, can reach each winter-wheat omission on a 730-day horizon; helpers alone do not count.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `TOOL_REGISTRY` exposes plant/spray/fertilize/harvest/store verbs; `exportToolSchemas` publishes schemas. Plant orders accept `cropId` validated against `CROP_IDS`, which contains `winter_wheat`. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/catalog/schemas.ts#CROP_IDS` |
| Registration/availability predicate | `availableToolsForState` filters by phase/domain; field-work verbs are registered in `fieldWorkToolEntries` and stay visible whenever the field domain is active (standard opening `F-001`). No wheat-specific hide predicate. | `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` |
| Handler | `plant_field` creates a work order; a paid/bound order is gated by `isBoundWorkOrder`. A Sep 20–Oct 5 late plant and a pre-Oct 5 freeze exposure are committable; warnings are advisory. | `src/farmbench/tools/registry-work-order-planting.ts#isBoundWorkOrder`, `src/farmbench/tools/work-order-planning.ts#outsideCatalogWindowWarning`, `src/farmbench/tools/work-order-planning.ts#plantingFrostStandFails` |
| Engine mutation | Completion writes `cropStand` (`cropId winter_wheat`, `vernalizationHours`, GDD/stage, plantDay) via `applyCropWorkOrderCompletion`; vernalization gate is enforced at staging, not at order refusal. | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, `src/farmbench/engine/phenology.ts#createCropStand` |
| Scheduler/Night caller | `createSchedulerSystem` fires completion; nightly agronomy advances chill/GDD and `runTick` orders the systems; `dailyWeather` supplies autumn chill and winterkill exposure. | `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`, `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/weather.ts#dailyWeather` |
| Persisted state | `F-001.cropStand` (`vernalizationHours`, `vernalizationIncluded=true`) mutates; `plantingWindowsForCrop` / `plantingWindowDeadlines` derive Aug 25–Oct 5 from the catalog. | `src/farmbench/tools/work-order-planning.ts#plantingWindowsForCrop`, `src/farmbench/tools/work-order-planning.ts#plantingWindowDeadlines` |
| Observation/alert | `outsideCatalogWindowWarning` is non-blocking with `enablingTool`; chill/stand state is readable via `vernalizationProgress` through observability before winter. | `src/farmbench/tools/work-order-planning.ts#outsideCatalogWindowWarning`, `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | `replant:true` retriggers planting; `replantTriggered` + `replantEconomics` price the second pass (autumn replant only; spring replant cannot cure a missed vernalization year). | `src/farmbench/engine/timing-curves.ts#replantTriggered`, `src/farmbench/engine/timing-curves.ts#replantEconomics` |
| Buyer/disposal gate | Not reached at trigger time; grain/straw sale later consumes the lot through `settledLotPriceCents`. | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Ledger/NAV settlement | Seed/fertilizer charge at order binding; `assertStateInvariants` validates at Night close; `computeNav` marks the growing stand via `growingCropValueCents`. | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/crop-valuation.ts#growingCropValueCents` |

Reachability notes: late plant, warm-autumn chill failure, missed Feekes 10.5.1 spray, winterkill, unharvested stand past Jul 20 (year two), and damp-bin entry are all committable on a 730-day horizon. The cross-year harvest leg is unreachable on a 365-day horizon by construction (F-WW-01).

Verdict: Partially functional
Evidence class: source-verified
