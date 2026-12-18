# Gate 4 - Propagating

**Verdict: PARTIAL.** Infrastructure failure genuinely reaches drainage, field access, storage, livestock and theft; storm/fire reach machine condition, resale and NAV. Loader construct itself does not reach crops, compaction or neighbours, and a "bad grade floods the neighbour" chain has no construct-quality input.

## Gate record

| Record | Value |
|---|---|
| Public tool/action and schema | `register_infrastructure_asset`, `inspect_infrastructure_asset`, `repair_infrastructure_asset`, `repair_structure`, `start_work_order`/`activate_work_order` (construct), `start_work_order` (drain/irrigate), `repair_tile`, `get_infrastructure_status`, `get_drainage_status` |
| Registration/availability predicate | Phase gates; handler bounds `MAX_INFRASTRUCTURE_ASSETS = 100`, known field id, cash; failed asset gate applies to field orders |
| Handler | `infrastructureToolEntries`; `createOperationWorkOrder`; `activateOperationWorkOrder`; `applyFieldOperationCompletion` |
| Engine mutation | `asset.failed`/`conditionPct`; `applyInfrastructureServiceDerates` writes `field.infrastructureServiceFactor` and `field.drainage.assetServiceFactor`; `stampDrainageRunoff` writes bounded runoff stamps; `applyStructureWeatherDamage`/`applyMachineStormDamage`/`applyFloodAssetExposure` write condition/resale |
| Scheduler/Night caller | `advanceInfrastructureNight` (inside `runNightAutomations`); `runScheduler` checks `infrastructureBlocksField`; `createMachinerySystem` damage pass |
| Persisted state | `extendedSystems.infrastructure.assets[]`, `infrastructure.runoffStamps[]`, `fields[].infrastructureServiceFactor`, `fields[].drainage.assetServiceFactor`, machine/structure condition and resale, `stormDamagePct`, `lastFloodDamageEventId` |
| Observation/alert | `INFRASTRUCTURE_FAILED*` and `INFRASTRUCTURE_INSPECTION_DUE` notices with `failedAssetIds`/`enablingTool`; `get_infrastructure_status` fields `overdueDays`, `daysUntilDue`, `serviceFactor`, `blockingCode`; `get_drainage_status` fields `effectiveDrainageMmPerDay`, `infrastructureServiceFactor`, `outletBlocked`, `blowoutProbability`; `MACHINE_STORM_DAMAGE`, `FLOOD_ASSET_DAMAGE`, `DRAINAGE_RUNOFF_PERSISTED` |
| Recovery action | `inspect_infrastructure_asset`, `repair_infrastructure_asset`, `repair_structure`, `repair_tile`, `manage_water_ops` block/unblock, `protect_flood_assets` |
| Buyer/disposal gate | Conditioned asset/structure values feed sale and NAV |
| Ledger/NAV settlement | Registration structures/cash; repair repairs/cash; NAV prices infrastructure condition and structure/storage buckets |
| Exact source symbol(s) | `src/farmbench/engine/infrastructure-assets.ts#infrastructureBlocksField`, `#advanceInfrastructureNight`, `#applyStructureWeatherDamage`, `#applyMachineStormDamage`, `#applyFloodAssetExposure`; `src/farmbench/engine/infrastructure-service.ts#drainageAssetServiceFactor`, `#applyInfrastructureServiceDerates`; `src/farmbench/engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay`; `src/farmbench/engine/events.ts` lines 1189-1223 |
| Evidence class | source-verified |

## Propagation paths that exist

- Failed ditch/culvert/lane/field-entrance asset -> `infrastructureBlocksField` returns true -> field work orders are skipped/paused and `infrastructureFieldGate` names the failed ids and repair tool.
- The same failed assets multiply `drainageAssetServiceFactor` -> persisted `field.drainage.assetServiceFactor` -> `effectiveDrainageCoefficientMmPerDay` -> waterlogging/trafficability. This is the real ditch/culvert -> crop path.
- Newly failed drainage assets stamp bounded runoff records (`stampDrainageRunoff`, `DRAINAGE_RUNOFF_STAMP_WATER_MM`, `DRAINAGE_RUNOFF_STAMP_SOIL_KG_HA`, max 60 stamps) which persist and attribute water/soil to the field.
- Failed fences/gates feed `failedInfrastructureKinds` (pasture assignment refusal) and `THEFT_UPLIFT_BY_ASSET` (0.35 fence, 0.2 gate) in the theft-deterrence factor.
- Failed barn removes 20 head of housing capacity; failed grain bin/silo raises storage spoilage; failed well/pump refuses irrigation/stock water; failed generator disables backup power.
- Storm/flood damage machine and structure condition and resale, which reaches NAV and sale quotes through `withRecomputedResale`/`applyStructureConditionWrite`.

## Propagation paths that do not exist

- Loader construct does not write `field.compaction`: `compactionUplift` is consumed only at planting completion (`crop-completion.ts` line 1202), never on a construct pass. A heavy bucket over saturated ground therefore leaves no soil or crop compaction.
- Construct does not touch the crop stand: `applyFieldOperationCompletion` for `construct` only calls `applyStructureConstruction`; there is no crop damage, lodging or stand-loss write.
- Construct has no quality/defect output, so a poorly graded ditch is identical to a good one; the only drainage coupling is the pre-existing failure state of a registered asset.
- No loader path writes neighbour standing or a neighbour liability (no shared helper is called from construct).
- `perimeter_fence` is a `Structure`, not an `InfrastructureAssetState`; a failed fence structure reaches housing/energy service but not the gate/livestock-escape path that only reads infrastructure assets.

## Positive/negative scenarios

- Positive: register a ditch (100,000c), let Night failure set `failed`, then a field order is blocked and drainage effective coefficient drops by the published derate; `repair_infrastructure_asset` restores 100 and the factor to 1.
- Negative: a loader construct on a structure with no linked infrastructure asset changes no field drainage factor.
- Negative (gap): a construct order with a low-skill operator and saturated ground produces the same +10 structure condition and the same `field.compaction` as a careful pass.
