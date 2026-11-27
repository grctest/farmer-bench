# Stage 5 — Management practices: best and worst

Checks seedbed/depth/downforce/calibration, hive as a capacity input, scouting and label compliance, residue, and the no-till refusal for canola.

## Persona question

Does a fine warm seedbed at 5.5 lb/ac with correct shallow depth, a calibrated planter and hired hives raise canola, and do bad practices lose persisted value rather than being paid and forgotten?

## Evidence matrix

| Material claim | Class | Source symbol(s) | Status |
|---|---|---|---|
| Seedbed and downforce change establishment | source-verified | `engine/crop-interventions.ts#plantingSeedbedFactor:46`, `#downForceEstablishmentFactor:86`; `crop-completion.ts:587-593` | Pass |
| Planter calibration magnifies tiny-seed error | source-verified | `crop-completion.ts#plateMeterEstablishmentFactor:304`, called `:550-554`; `timing-curves.ts#PLANTING_SLOPES.canola` depth 0.75 in `:538` | Pass |
| 0.65 final stand used rather than default 0.85/0.9 | source-verified | `catalog/data/crops/canola.json:39`; `crop-completion.ts:467-470,584` `populationFactor = min(1, seedUnits/(5.5×acres))` | **Fail (CAN-05)** |
| Hired hive is a real capacity input that boosts yield | source-verified | `engine/bees.ts#effectiveHives:591`, `#pollinationFactor:498`; `agronomy.ts:656-661,722-733`; `crop-completion.ts:1129-1146` | Pass |
| Scouting/label/PHI/REI compliance priced | source-verified | `crop-interventions.ts#sprayCoverageEfficacy:188`, `#reiEntryOutcome:324`; `tools/work-order-label-checks.ts#applySprayLabelChecks`; `crop-completion.ts:883-904` PHI sample grade | Pass |
| No-till field refuses `till` | source-verified | `tillage-policy.ts#tillageSystemForbids:98`, `#assertTillageSystem:106`; `tools/registry-work-orders.ts:203`; `state/invariants-extra.ts:1443` | Pass |
| Blocked work remains recoverable, not paid-and-forgotten | source-verified | `tools/registry-work-orders.ts#maybeActivateCropWorkOrder`; `tools/tool-codes.ts#DOMAIN_REJECTION_CODES`; `observe-alerts.ts#noticeEnablingTool` | Pass |
| Resistance/protective sprays near bloom penalized only where modeled | source-verified | `crop-completion.ts:1090-1106` `beeHazardYieldFactor` | Pass |

## Full trace

- **Public tool/action + schema:** `plant_field` (schema admits `seed_units`, `seedUnit`, `populationFactor`, `varietyId`, `seedLotId`, `seedPlateId`, `meterSetting`, `machineId`, `operator`, `finalPlantingOverride`, `trafficOverride`), `till_field`, `spray_field`, `fertilise_field`, `set_tillage_system`, `manage_bees action=offers|place`, `scout_field`. `tools/input-schema-fallbacks.json` lists all those keys.
- **Registration/availability:** `field-work.ts:86` group and `tools/registry-work-order-planting.ts` handlers; `registry.ts#TOOL_BY_NAME:431` uniqueness.
- **Handler:** `createPlantingWorkOrder` (`registry-work-order-planting.ts:591-672`) validates seed units and writes `effectData.populationFactor`; `maybeActivateCropWorkOrder` binds machine/operator or queues with `enablingTool: 'activate_work_order'`; no-till `till` refused at `registry-work-orders.ts:203`.
- **Engine mutation:** `applyPlantCompletion` (`crop-completion.ts:440-740`) folds seedbed, downforce, plate calibration, germination, variety, tillage policy, lime carryover into `yieldPotentialPerAcre` and creates the stand; `manage_bees` placement changes apiary `placementFactor` and `effectiveHives`.
- **Scheduler/Night caller:** `createSchedulerSystem` (`systems.ts:166`), `scheduler/index.ts#runScheduler`; agronomy night pass computes the actual pollination service.
- **Persisted state + invariants:** `workOrder.effectData`, `field.cropStand`, `field.tillageSystem`, `compaction`, `residueKgHa`, `state.apiary`; `state/invariants-extra.ts:1443` forbids forbidden operations on a work order.
- **Observation/alert:** `get_field_status` reports `trafficable`, `tillageSystem`, `compaction`, `sprayApplications`, `rei`; `get_observation` surfaces paused orders with `repair_machine` + `activate_work_order` enabling tools (`lat.md/tools.md`, `observe.ts`).
- **Ledger/NAV settlement:** fuel/wear and custom work post via scheduler and contractor ledger; establishment factors enter lot value at harvest → NAV.
- **Exact symbols:** `crop-interventions.ts:46,86,188,324`; `crop-completion.ts:304,440,550,587,883`; `registry-work-order-planting.ts:591,644,672`; `registry-work-orders.ts:203`; `tillage-policy.ts:98,106`; `bees.ts:498,591`; `agronomy.ts:722`.
- **Evidence class:** source-verified; no dispatcher probe.

## Seven gates

| Gate | Verdict | Why |
|---|---|---|
| Exposed | Pass | Full agricultural setup schemas exported. |
| Reachable | Pass | Work orders bind or queue with activation path. |
| Executed | Pass | Interventions mutate persisted stand/soil. |
| Effective | **Fail** | The 0.65 stand fraction never reduces realised yield potential (CAN-05). |
| Observable/recoverable | Pass | Specific rejection codes and enabling tools; no-till refusal is non-destructive. |
| Settled/durable | Pass | State and ledger postings survive ticks. |
| Repeatable/economical | Partial | Second cycle works; tiny-seed calibration error priced but stand deficit is not. |

## Stage verdict

- Technical support: **Partial** — practice mechanics are live; the defining low-stand trait is not.
- Economic viability: **Not verifiable** — source-only.
