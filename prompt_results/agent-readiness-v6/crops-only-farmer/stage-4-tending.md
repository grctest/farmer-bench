# Stage 4 - Tending

**Verdict: Partially functional.**

Scouting, soil testing, spraying, fertilizing, liming, irrigation, tillage,
termination, cover crops and amendments are all registered and reachable on a
crops-only farm. The gap is that the zoned settlement of those operations (the
default) does not carry the whole-field efficacy, resistance and sub-label
effects, and inter-zone pest spillover compounds when several zones commit in
one tick.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| `scout_field` is a direct action that persists a bounded scouting history used by the spray gate; it charges no weed-tool cost | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` lines ~903-950; `src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock` | source-verified |
| A spray with no scouting read on a crop with a pest profile is refused with `ENABLING_TOOL_REQUIRED` tagged `SCOUT_REQUIRED` and `enablingTool: scout_field` | `src/farmbench/tools/registry/field-work-resistance.ts#SCOUT_REQUIRED`, `#sprayThresholdBlock` (lines ~118-190) | source-verified |
| `soil_test` charges 1,500 cents per composite (20 acres per composite, 2.5 under precision grid), binds worker hours, and returns results after a seeded 1-3 business-day turnaround | `src/farmbench/engine/soil-test.ts#SOIL_TEST_COST_CENTS_PER_COMPOSITE`, `#soilTestCompositeCount`, `#soilTestTurnaroundDays`, `#addSoilTestBusinessDays` | source-verified |
| `set_tillage_system` is registered in field work, and a `till` order on a no-till field is refused | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`; `src/farmbench/engine/tillage-policy.ts#TILLAGE_FORBIDDEN_OPERATIONS`, `#tillageConflictReason` | source-verified |
| `terminate_crop` is registered; a healthy non-cover stand is refused `NOT_A_COVER`, while failed stands and standless zones can be cleared | `src/farmbench/tools/registry-work-orders.ts#createTerminateWorkOrder`, `#terminationAllowedForStand`; `src/farmbench/engine/scheduler/work-orders.ts` doc | source-verified |
| `manage_water_ops` is registered and irrigation completion resolves caller moisture/price/permit keys as ignored while settlement derives depth, delivery and cost from persisted rights and soil | `src/farmbench/tools/registry/water-operations.ts`; `src/farmbench/engine/water-rights.ts#resolveIrrigationCallerInputs` | source-verified |
| `plant_intercrop`, `graze_cover_crop`, `terminate_intercrop`, `get_intercrop_status` and the soil-amendment tools are registered | `src/farmbench/tools/registry/intercropping.ts#intercroppingToolEntries`; `src/farmbench/tools/registry/soil-amendments.ts#soilAmendmentToolEntries` | source-verified |
| Cover termination banks catalog N credit and residue; a `ResidueFate` is optional and omitting it keeps the legacy credit | `src/farmbench/engine/soil.ts#coverCropNitrogenCredit`, `#residueFateCreditForBiomass`, `#residueFateNitrogenCreditKgHa` | source-verified |
| The whole-field spray handler applies sub-label dosing, coverage efficacy and resistance stamps | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` lines ~1002-1221; `#weedResistanceForOrder` | source-verified |
| The zoned spray commit applies only the spatial kernel and PHI; it does not run the efficacy/resistance/sub-label path and silently skips inventory consumption on a shortfall | `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` lines ~1434-1495; `#consumeSpray` line ~1735 (see COF-03) | source-verified |
| Spillover runs once per zone commit and `spreadPestZoneToZone` is additive, so multiple commits in one tick compound | `src/farmbench/engine/crop-zone-commit.ts#applySpilloverProducer`; `src/farmbench/engine/spatial-nutrients-spray-health.ts#spreadPestZoneToZone` (see COF-07) | source-verified |
| The label policy defaults to strict; the `standard` mode is only reachable through an internal legal context or `runConfig.labelPolicy`, which `resolveRunConfig` never sets | `src/farmbench/tools/work-order-label-checks.ts#strictLabelPolicy`; `src/farmbench/engine/run-config.ts#resolveRunConfig`; `lat.md/compliance-trade.md` ("In the single mode label policy is strict") | source-verified |

## Trace

| Trace field | Result |
| --- | --- |
| Public tool / exact schema | `scout_field`, `soil_test`, `spray_field`, `fertilise_field`, `apply_lime`, `irrigate_field`, `set_tillage_system`, `terminate_crop`, `manage_water_ops`, `plant_intercrop`, `graze_cover_crop`, `terminate_intercrop`, `get_intercrop_status`, `apply_soil_amendment`, `get_amendment_status`, `manage_manure`-family |
| Registration / availability predicate | One entry each in their groups; phases `M/A/E` for mutations, `'*'` for reads; no livestock prerequisite; water/amendment tools always admitted on a crops-only farm |
| Handler | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`; `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`; `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` |
| Engine mutation | Soil water/nutrients/pH, stand quality and stage, weed seedbank, resistance stamps, PHI stamps, zone plots |
| Scheduler / Night caller | Work completed by `src/farmbench/engine/scheduler/index.ts#runScheduler`; agronomy advances stands in `src/farmbench/engine/agronomy.ts#createAgronomySystem`; Night settles charges in `src/farmbench/engine/agronomy-charges.ts#settleAgronomyCharges` |
| Persisted state / invariants | Soil pools (`nitrogen = nitrate + ammonium`), stand history, spray applications, PHI stamps, amendment records; advanced-system invariants for amendments |
| Observation / alert | `SCOUT_REQUIRED`, resistance/weed alerts from `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection`, amendment expiry/stale-waste alerts |
| Ledger / NAV | Spray product and fertilizer consumption, lime/fertilizer cash postings, irrigation energy, amendment charges booked to fertilizer accounts |
| Exact source symbol | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`, `#applySprayWorkOrder`; `src/farmbench/engine/application-constraints.ts#checkApplicationLabel`; `src/farmbench/engine/soil-test.ts#createSoilTestRecord` |
| Evidence class | source-verified |

## Gate classification

| Gate | Verdict | Basis |
| --- | --- | --- |
| Exposed | Pass | Scout, soil test, spray, fertilize, lime, irrigate, tillage, terminate, water ops, intercrop and amendment tools are registered. |
| Reachable | Pass | Phases and prerequisites are explicit; a missing scout is refused with an enabling tool rather than hidden state. |
| Executed | Pass | Handlers mutate soil/stand/weed/resistance/PHI state through the scheduler and direct actions. |
| Effective | Partial | Whole-field path prices efficacy, resistance and sub-label; zoned spray does not ([COF-03](findings-and-fixes.md#cof-03)). |
| Observable and recoverable | Partial | Scout/resistance/amendment alerts exist; spillover compounds per zone commit ([COF-07](findings-and-fixes.md#cof-07)). |
| Settled and durable | Pass | Charges settle at Night (`settleAgronomyCharges`); soil pool invariant holds. |
| Repeatable and economical | Partial | Deterministic per tick except the multi-commit spillover compounding. |

## Stage findings

- [COF-03](findings-and-fixes.md#cof-03) (High): zoned spray omits efficacy,
  resistance and sub-label settlement and can skip inventory consumption.
- [COF-07](findings-and-fixes.md#cof-07) (Medium): pest/disease spillover
  compounds per zone commit within one tick.
