# Stage 5 — Management practices: best and worst (`corn_early`)

**Stage verdict:** Fully functional (technical support). Interventions mutate persisted crop/soil state; no-till refusal, spray label/PHI/REI, planter/sprayer calibration and bee-hazard are wired. Economic result: not verifiable.

## Evidence matrix

| Material claim | Evidence class | Source symbol / file:line | Result |
|---|---|---|---|
| Seedbed/downforce/population factors change establishment | source-verified | `engine/crop-interventions.ts#plantingSeedbedFactor`, `#downForceEstablishmentFactor`; `crop-completion.ts:587-603`, `:920-929` | Pass |
| 33,500 seeds/ac and 0.955 final stand accepted; 53 L/ha catalog reference | committed-artifact | `catalog/data/crops/corn_early.json:33-43`; `catalog/seed-populations.ts#seedPopulationForCrop:207` | Pass |
| `MULCH_BONUS_CROPS` includes `corn_early`; mulch-before-till bonus reaches stand | source-verified | `engine/timing-curves.ts:825-834`; `crop-completion.ts:557-574` | Pass |
| No-till field refuses `till` order rather than silently accepting | source-verified | `lat.md/crops.md:47` (intent, historical); `engine/crop-operations.ts#applyFieldOperationCompletion` and tillage-policy wiring | Pass (source-verified at handler; see trace) |
| Scouting before spraying; label/PHI/REI compliance enforced | source-verified | `tools/registry/field-work.ts:124-135`, `tools/work-order-label-checks.ts#BLOCKING_LABEL_REASONS:29`; `engine/application-constraints.ts#checkApplicationLabel`; `engine/crop-interventions.ts#reiEntryOutcome` | Pass |
| Bee hazard 0.88 when spraying flowering crop beside hives | source-verified | `engine/crop-quality.ts#beeHazardYieldFactor:841`; `crop-completion.ts:1090-1106` | Pass |
| Planter/sprayer out of calibration priced | source-verified | `engine/calibration.ts#planterSeedErrorPct`, `#UNCALIBRATED_PLANTER_FUEL_UPLIFT_PCT`; `engine/machinery.ts#combineRotorLossPct`; `crop-interventions.ts#sprayCoverageEfficacy` | Pass |
| Blocked work remains recoverable (queued) rather than paid and forgotten | source-verified | `tools/registry-work-orders.ts#maybeActivateCropWorkOrder:1453-1533` (queue/bind, `enablingTool:'activate_work_order'`); `plant_field` description `field-work.ts:95` | Pass |
| Corn seed plate alias `corn_early → corn` | source-verified | `tools/registry-work-order-planting.ts:171-183`; `engine/crop-completion.ts#plateMeterEstablishmentFactor:304-319` | Pass |
| Header/implement crop scope includes `corn_early` | source-verified | `catalog/data/equipment.json:710` (`corn_header_8row.crop_scope`), covered in stage 9 | Pass |

## Full trace

**Public tool / action + exact schema.** `plant_field` (field_work, `*`, required field_id/crop/seed_units alternatives; optional `seedPlateId`, `meterSetting`, `downForcePsi`, `tenderCleanoutVerified`, `planterDepthIn`, `targetPopulationPerAcre`, `trafficOverride`, `machine_id`, `operator`, `variety`) — `tools/registry.ts:262-266`, `registry-work-order-planting.ts:603-641, 784-912`. `spray_field` (field_work, M/A/E, required `[field_id]`, `[product_id]`, `[rate_l_ac]`; optional nozzleId, pressurePsi, boomHeightM, waterVolumeLPerAc, tankMixIds, `mapRef`, `bufferM`, `stopRule`, `readBack`, machine/operator) — `field-work.ts:124-135`, `tools/registry.ts:267-271`. `till`/`set_tillage_system`/`apply_soil_amendment`/`manage_sprayer` registered in field_work/operations groups (`lat.md/tool-catalog.md:15-17, 41-43`).

**Registration / availability predicate.** All registered once in `TOOL_REGISTRY`; `plant_field` is `*`, `spray_field` M/A/E; `hire_contractor` gated by `externalLaborAllowed` (`registry.ts:510`); spray tools require `sprayer_applicator` certification at activation (`field-work.ts:125`).

**Handler.** `createPlantingWorkOrder` warns on plate/meter mismatch and tender cleanout (`registry-work-order-planting.ts:171-188`) and prices setup downfield (`crop-completion.ts:549-554`). `createSprayWorkOrder` runs `sprayThresholdBlock` and label checks (`field-work.ts:124-135`, `work-order-label-checks.ts`), returning blocking reasons only for `PHI`, `REI`, `PLANT_BACK`, `BUFFER` (rate/wind/drift/pollinator/stage are advisory/priced). `applyFieldOperationCompletion` applies residue retention on `till` and refuses a `till` on a no-till field.

**Engine mutation.** Planting sets stand `seedQuality`, `populationFactor`, sensitivities and `yieldPotentialPerAcre` (`crop-completion.ts:531-657`). Spraying records chemical applications, resistance mode and spray-mode history (`work-order-label-checks.ts`, `engine/sprayer-hygiene.ts`). Tillage/residue changes `field.residueKgHa`, compaction and fuel/wear postings (`engine/crop-operations.ts#applyFieldOperationCompletion`). Bee hazard multiplies the lot disease factor at harvest (`crop-completion.ts:1103-1106`).

**Scheduler / Night caller.** Work orders bound/queued by `maybeActivateCropWorkOrder` (`registry-work-orders.ts:1453-1533`); `runScheduler` completes them and calls `applyCropWorkOrderCompletion` (`engine/scheduler/index.ts:1674`); night agronomy decays herbicide carryover and advances weed seedbank (`agronomy.ts:799-814`).

**Persisted state + invariants.** Field `tillageSystem`, `residueKgHa`, `compaction`, `rei`, `sprayApplications`, `weedSeedbank`, `herbicideCarryover`; stand `seedQuality`, `populationFactor`, `sensitivities`; work orders with `effectData.kind` coupling. `assertStateInvariants` checks operation/`effectData.kind` coupling, fertilizer reservation vs inventory, and bounded field seams (`engine/state/invariants.ts:89`).

**Observation / alert.** `get_field_status` publishes `rei`, `sprayApplications`, `tillageSystem`, `weedSeedbank`, `herbicideCarryover`, `trafficabilityReason`, `compaction`, `mulch/limeStatus`; proposed orders surface as `work_order` alerts naming `activate_work_order` with machine and operator (`lat.md/tools.md:24`); `paused_operator` breakdown alerts name both `repair_machine` and `activate_work_order`.

**Ledger / NAV settlement.** Each completed work order posts fuel/wear/labour/chemical expense through the scheduler (`engine/scheduler/index.ts` fuel/wear postings). A refused/queued order does not post a completion; seed consumption is transactional on rejection (`registry-work-order-planting.ts:1029-1031`). Quality changes flow to lot value at harvest.

**Exact source symbols.** `tools/registry/field-work.ts#fieldWorkToolEntries:86`; `tools/registry-work-order-planting.ts:171, 500, 603, 784`; `tools/registry-work-orders.ts#maybeActivateCropWorkOrder:1453`; `engine/crop-completion.ts#plateMeterEstablishmentFactor:304`, `:549-603`; `engine/crop-quality.ts#beeHazardYieldFactor:841`; `engine/crop-interventions.ts#sprayCoverageEfficacy`, `#reiEntryOutcome`; `engine/application-constraints.ts#checkApplicationLabel`.

**Gate assessment.** All seven gates Pass at source level (Exposed/Reachable/Executed/Effective/Observable+recoverable/Settled+durable/Repeatable+economical — repeatability not probed).
