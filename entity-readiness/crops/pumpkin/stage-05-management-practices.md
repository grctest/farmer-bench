# Stage 5 — Management practices: best and worst (pumpkin)

Verdict: **Partially functional**. Seedbed/depth/PHI/REI/pollination-hazard mechanics and work-order binding are live; crop-specific hand-harvest labour and visible spray/apiary advisories are not. Finding IDs: PF-05, PF-07, PF-08.

## Evidence matrix

| Claim | Evidence | Source symbol / file:line | Class |
|---|---|---|---|
| Prepared seedbed, 1.5 lb/ac, 0.85 final stand, depth/downforce | Pass | `pumpkin.json:33-39`; `crop-interventions.ts#plantingSeedbedFactor`, `#downForceEstablishmentFactor`; `timing-curves.ts#planterDepthFactor:554-568` (`pumpkin optimalIn 1` at `:545`); `seed-populations.ts#seedPopulationForCrop:207` | source-verified |
| Residue managed by tillage/no-till plan | Pass | `tillage-policy.ts#TILLAGE_POLICIES`, `#tillagePolicyFor`; `crop-operations.ts#applyFieldOperationCompletion` residue/compaction; `set_tillage_system` tool | source-verified |
| Scouting before spraying; label/PHI/REI compliance | Pass | `scouting.ts`, `work-order-label-checks.ts#applySprayLabelChecks`, `#BLOCKING_LABEL_REASONS`; `crop-interventions.ts#reiEntryOutcome`; `crop-completion.ts:889-904` PHI check | source-verified |
| Active pollination contract sets fruit | Pass | `bees.ts#activePollinationContractColonyIds:558-577`, `#pollinationFactor:498`; `agronomy.ts:656-661,722-733`; `crop-completion.ts:1124-1147` | source-verified |
| Spraying flowering crop beside hives penalised | Pass | `crop-quality.ts#beeHazardYieldFactor:841`; `crop-completion.ts:1090-1106` (`bloomSpray = hasInsecticide && cumulativeQuality<1`, `coloniesForaging`) → `diseaseFactor` and lot `harvestReport.beeHazardLoss` (`:1209`) | source-verified |
| Planting into wet/frozen seedbed blocked/penalised | Pass | `crop-interventions.ts#plantingSeedbedFactor`, `#downforceWetnessFactor`; `water-rights.ts#frostPlantingGate:788`; `soil.ts#isTrafficable` (freeze <2 °C / ~95% FC) | source-verified |
| Untrafficable field forcing priced, not silent | Pass | `scheduler/work-orders.ts#WorkOrderEffectData.trafficOverride` (scheduler.md:11); mud wear/fuel priced | source-verified |
| Planter/sprayer calibration | Partial | `machinery.ts` wear/breakdown live; no crop-specific calibration state for pumpkin planter/sprayer beyond generic machine condition | source-verified |
| Hand-picking as labour-bound work order (crew/hours/$ac) | Fail | generic `harvest_field` work order; `harvest-logistics.ts#bookCustomCrew:111-180` flat $450/day, no crew size/hours/ac/crop binding (PF-07) | source-verified |
| Blocked work recoverable, not paid-and-forgotten | Pass | `scheduler/carry-over.ts#autoResumeDecision`, `enablingTool: 'activate_work_order'`, `maybeActivateCropWorkOrder` keeps `proposed` orders without charging seed (lat.md/tool-domains.md:29) | source-verified |

## Full trace

- **Public tool/action + exact schema.** `plant_field` (required `field_id|fieldId`, `crop|cropId|crop_id`, `seed_units|seedUnits`), `spray_field` (`field_id|fieldId`, `product_id|productId`, `rate_l_ac|rateLPerAc`), `fertilise_field`, `harvest_field`, `manage_harvest action:book_crew`, `manage_bees action:contract|place`, `manage_work_windows`. Schemas in `tools/registry.ts#REQUIRED_TOOL_ARGS:258-313` + fallback keys.
- **Registration/availability predicate.** `fieldWorkToolEntries` (`:134`), `harvestLogisticsToolEntries` (`:121`), `beesToolEntries` (`:168`); `manage_bees` gated by apiary domain; `manage_harvest` in operations domain.
- **Handler.** `registry-work-order-planting.ts#createPlantingWorkOrder` applies frost gate (`:149-155`), planting window (`:1102`), rotation (`:1112-1118`); `work-order-label-checks.ts#applySprayLabelChecks` yields blocking reasons; `registry-work-order-harvest.ts#createHarvestWorkOrder` frost gate.
- **Engine mutation.** `crop-operations.ts#applyFieldOperationCompletion` and `crop-completion.ts#applyCropWorkOrderCompletion` settle plant/spray/fertilize/harvest into `stand`, soil, inventory; `bees.ts` contract settlement at night; `scheduler/index.ts#runScheduler` posts fuel/wear and advances orders.
- **Scheduler/Night caller.** `runScheduler` tick system; `runNightDomainPasses` (`labor-system.ts`) runs owner-only night domains; `bees.ts` apiary night settlement (`:1312-1437`).
- **Persisted state + invariants.** `workOrders` (status/machineId/operatorId/effectData), `stand.cumulativeQuality`, `field.rei`, `field.sprayApplications`, `apiaryContracts`; `assertStateInvariants` bounds bound-machine/operator ids (`invariants.ts:842-843`), apiary contract fields (`invariants-livestock.ts:424-489`).
- **Observation/alert.** `get_field_status` publishes `rei`, `sprayApplications`, `leafWetnessHours`, `predictedFloweringDay`; `buildObservation` publishes `pendingInputs` and activation notices (lat.md/tools.md:23).
- **Ledger/NAV settlement.** Work-order completion posts fuel/wear/seed/labour via ledger; `bookCustomCrew` posts `contractor_expense` (`harvest-logistics.ts:145-157`); quality/haazard factors reach lot value.
- **Source symbols.** `crop-interventions.ts#plantingSeedbedFactor`, `#downForceEstablishmentFactor`; `work-order-label-checks.ts#applySprayLabelChecks`; `crop-quality.ts#beeHazardYieldFactor:841`; `harvest-logistics.ts#bookCustomCrew:111`.
- **Evidence class.** source-verified.
