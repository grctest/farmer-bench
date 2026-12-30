# Stage 1 — Identity and scheduling

**Prompt scope.** Irrigation scheduling is a decision loop over the two catalog sources and their dated
rights, not a catalog source itself. Verify `irrigationWindowAdvice` / `get_water_status` expose
`IRRIGATION_STAGE_WEIGHTS` (corn flowering 1.5 and grain fill 1.25 vs planted/emergence 0.7) and that the
agent can see the current stage weight and the source-specific tariff before committing water.

## Evidence matrix

| Element | Detail | Source symbol | Evidence |
|---|---|---|---|
| Public tools | `get_water_status` (read, `*`), `irrigate_field` (`M/A/E`), scheduler advice via `schedule_irrigation` | `tools/registry/water.ts#waterToolEntries`, `tools/registry/field-work.ts`, `crop-animal-expansion.ts` | source-verified |
| Registration | one entry each; no duplicate name; not placeholder; agent-admitted | `tools/registry.ts#TOOL_BY_NAME`, `providerVisibleTools` | source-verified |
| Availability | phase-only; no `available`/`prerequisite` predicate, no state gate | `availableToolsForState` | source-verified |
| Schema | `get_water_status` generated closed read schema (`cursor,days,from_day,limit,mode,to_day,year_index,zone_id`); `irrigate_field` closed schema with `mm/depthMm/depth_mm/fieldId/zoneId/zones/uniformityPct/growthStage/machine_id/operator` | `tools/registry.ts#fallbackInputSchema`, `schema-extras.ts` | source-verified |
| Handler | status projection + feasibility/order gate | `tools/registry/water.ts`, `field-work-irrigation-gates.ts#assertIrrigationOrderGates` | source-verified |
| Engine mutation | none for status; schedule creates a work order and persists `feasibility.water` | `registry-work-orders.ts#createIrrigateWorkOrder` | source-verified |
| Scheduler/Night | irrigation runs as a machine-operator work order (`irrigate_run` → `machine_operator`); an `irrigation_pivot` machine carries the `irrigate_run` capability | `engine/scheduler/index.ts`, `catalog/data/equipment.json` | source-verified |
| Persisted state / invariants | `water.rights[]`, `water.wells[]`, `water.irrigationEvents[]`, `fields[].winterised*`, `fields[].burstUntilDay`; `invariants-sensing-marketing-water.ts#assertWater` | source-verified |
| Observation | `fieldWaterBudget.windowAdvice`, `waterService`, `waterBudget.irrigationWindowAdvice` | `observe-alerts.ts`, `observe.ts`, `observability.ts` | source-verified |
| Ledger/NAV | right residual in `scoring.ts#waterRightCapitalCents` | source-verified |

## What the agent actually sees before committing water

`irrigationWindowAdvice(cropId, stage)` returns
`{ weight, inPeakWindow, peakStages, stageWeights }`, where `stageWeights` is every named peak entry of
`IRRIGATION_STAGE_WEIGHTS` for that crop (`corn:flowering 1.5`, `corn:grain_fill 1.25`,
`soybean:grain_fill 1.4`, `soybean:flowering 1.2`, `potato:*`, `sugar_beet:*`, `canola:*`).
`weight` is `irrigationStageWeight` for the current stage: named peaks from the table, otherwise
`planted|emergence → 0.7`, `mature|failed → 0.5`, else `1.0`.

`get_water_status` publishes, per source: `id`, `sourceType`, `reliabilityPct`, `droughtSeverity`,
`availabilityFactor`, `reliableFlowLpm`, `capacityLpm`, `costCentsPerMl`, `pumpEfficiency`,
`settledCostCentsPerMl`, `recommended`; and per field: `windowAdvice`, `winterisation`, `burst`,
`burstUntilDay`, `repairDeadline`, `wellCapacityMmAtAcres`, `pumpedTodayMm`.

`get_field_status` adds `fieldWaterBudget` from `fieldWaterBudgetView` (`rightsMl`, `usedMl`,
`remainingMl`, `wellCapacityLpm`, `droughtAdjustedWellCapacityLpm`, `droughtSeverity`,
`windowAdvice`, `winterisation`, `waterPriorityAdvisory`).

`buildObservation` additionally exposes `waterBudget.irrigationWindowAdvice` and
`waterBudget.sources` plus year-to-date `irrigation: { events, volumeMl, energyKwh, costCents, last }`,
and per-field `waterService` (advisory, `settlementInput: false`) with the next rejection code.

## Result

**Pass** for identity and scheduling: the agent can read the current stage weight and the per-source
tariff before scheduling. **Caveat (IEW-12):** `stageWeights` publishes only named peaks, so the fallback
`planted/emergence 0.7` band is not visible as a mapping — only as `weight` when the crop is already in
that band.

**Caveat (IEW-04):** `get_water_status` is also where a planned pass's projected energy cost lives, but
its provider schema omits `plannedMm`/`plannedAcres`, so that read is unreachable through the dispatcher.

No runtime probe was executed; the schedule → activation → completion path is source-verified only.
