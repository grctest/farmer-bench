# Stage 5 — Management practices: best and worst

Stage verdict: **Partially functional**. Planting/spray/fertilize/till work orders bind resources or queue with recovery; the nurse-crop option and flag-driven mulch/stubble effects are not present.

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| Seedbed, downforce, planter depth shape establishment | source-verified | `crop-interventions.ts#plantingSeedbedFactor`, `#downForceEstablishmentFactor`; `timing-curves.ts:554` `planterDepthFactor`; `crop-completion.ts:587-594` | Pass |
| 2.5 bu/ac seed debited on plant and replant | source-verified | `registry-work-order-planting.ts:591-602,643-667,1046-1058`; `crop-completion.ts:460-470` | Pass |
| 340 L/ha planting rate is a published reference but not a metered debit | source-verified | `crops/oats.json:40-43`; `machineFuelBurnL` uses per-operation fuel, not L/ha | Partial (OAT-15) |
| Scout-before-spray and label/PHI/REI gates | source-verified | `field-work.ts:126-135`; `work-order-label-checks.ts#BLOCKING_LABEL_REASONS`; `crop-completion.ts:883-904` PHI | Pass |
| `MULCH_BONUS_CROPS` includes oats and credit reaches state | source-verified | `timing-curves.ts:824-834`; `crop-completion.ts:566-574,731-733` | Pass |
| No-till `till` order refused | source-verified | `crop-completion.ts`/`tillage-policy.ts` via `createOperationWorkOrder` `TILLAGE_SYSTEM_CONFLICT` (`registry-work-orders.ts:203-213`) | Pass |
| Nurse-crop option changes persisted state | source-verified | no `nurse` in `src/`; `intercropping.ts:40-63` has no oats companion | **Fail** (OAT-02) |
| Blocked work stays recoverable, not paid-and-forgotten | source-verified | `maybeActivateCropWorkOrder` keeps `proposed` with `workOrderId`/`enablingTool` (`lat.md/tool-domains.md:29`, committed doc; source `registry-work-orders.ts`) | Pass |
| Combine/header calibration affects oats lot | source-verified | `registries-work-order-harvest.ts:144` `headerMismatchAtOrder`; `equipment.json:658-690` `grain_header_20ft` scope includes oats; `harvest.ts:189-239` `combineLossFromSettings` | Pass |
| Population-band check uses correct bu/ac→seeds/ac units | source-verified | `registry-work-order-planting.ts:648-654` compares `seedUnits/ac` (≈2.5) to seeds/ac band (500k–1.8M) | **Fail** (OAT-06) |

## Full trace

1. **Public tool / action + exact schema.** `plant_field`, `spray_field`, `fertilise_field`, `harvest_field`, `terminate_crop`, `set_tillage_system`, `start_work_order` (`operation: 'bale_straw'` supported), `manage_harvest` (`assignGrainCart`, `bookCustomCrew`, `setStrawFate`), `scout_field`. Generated closed schemas; `REQUIRED_TOOL_ARGS` for `plant_field`, `spray_field`, `fertilise_field`, `harvest_field`, `terminate_crop` (`tools/registry.ts:258-313`). `dry_run` is in `DRY_RUN_DOMAINS` for field_work/operations and exported in schemas (`registry.ts:198-209,615-629`).
2. **Registration / availability predicate.** `fieldWorkToolEntries` (`registry.ts:134`), `harvestLogisticsToolEntries` (`:121`), `schedulerToolEntries` (`:133`); `TOOL_BY_NAME` uniqueness (`:432-441`); `availableToolsForState` (`:498-517`).
3. **Handler.** `createPlantingWorkOrder` (`registry-work-order-planting.ts:385-1123`) resolves catalog crop, inventory seed, deductions, frost/cold gates, and calls `maybeActivateCropWorkOrder(...,{requireRunnable:true})` (`:1059-1062`); `createHarvestWorkOrder` (`registry-work-order-harvest.ts`) checks header scope at order creation (`:144`); `field-work.ts:126-135` applies spray resistance/threshold blocks before booking.
4. **Engine mutation.** `applyPlantCompletion` creates `cropStand`, compaction and residue records (`crop-completion.ts:640-740`); `applyFieldOperationCompletion` applies till/mulch/roll residue and compaction (`crop-operations.ts:1025-1276`); `setStrawFate` writes `field.strawFate` (`harvest-logistics.ts:183-195`) — a field label, not a lot; `bale_straw` completion mints a `straw-bedding` kg lot from generic residue (`crop-operations.ts:1278-1316`).
5. **Scheduler / Night caller.** `createSchedulerSystem` (`scheduler/index.ts`) gates completion, binds qualified operator via `operatorQualifiedForOperation`, posts fuel/wear (`lat.md/scheduler.md:35`); `runTick` runs scheduler before agronomy (`tick.ts:26-43`); machinery night pass applies single-writer combine loss (`machinery-system.ts:298,736`) guarded by `hasCombineLossApplied` (`harvest.ts:16-20`).
6. **Persisted state + invariants.** `workOrders[].status/effectData`, `field.cropStand`, `field.residueKgHa`, `field.tillageSystem`, `field.strawFate`, inventory lots; `state/invariants.ts:270` validates application quantity, `:380-420` storage compatibility, `:699` ledger cash.
7. **Observation / alert.** `buildObservation` surfaces proposed orders as `work_order` alerts naming `activate_work_order`, paused-breakdown alerts naming `repair_machine` (`lat.md/tools.md:24`, committed doc; source `engine/observe-alerts.ts`); `get_field_status` publishes `establishment factors` and `pendingInputs` (`lat.md/agent-readiness.md:113`); `get_action_capacity` reports binding slots.
8. **Ledger / NAV settlement.** Seed consumption posts seed/inventory or seed/cash (`registry-work-order-planting.ts:342-380`); spray/fertilizer/till costs post through work-order completion; `bale_straw` credits `other_income` at harvest completion and mints inventory `straw-bedding` valued at 12¢/kg (`crop-operations.ts:1283-1315`, `products/bedding.json:6-9`); `sell_bulk_lot` settles that kg lot from catalog price with caller prices ignored (`tools/registry/manure.ts:33-127`).
9. **Exact source symbols.** `registry-work-order-planting.ts:385` `createPlantingWorkOrder`, `:648` population check, `:920` cold gate; `registry-work-orders.ts:184` `createOperationWorkOrder`, `:203` tillage conflict; `harvest.ts:189` `combineLossFromSettings`, `:309` `headerMismatchAtOrder`; `harvest-logistics.ts:183` `setStrawFate`; `crop-operations.ts:1278` bale straw.
10. **Evidence class.** `source-verified`; release/remediation notes are `committed-artifact`.

## Gate assessment

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | All management tools registered once with admissible schemas. |
| Reachable | Pass | Inventory/cash/capacity gates with enabling tools. |
| Executed | Pass | Orders bind or queue with actionable activation. |
| Effective | Partial | Real mutations, but nurse-crop seam absent and population warning wrong (OAT-02/06). |
| Observable + recoverable | Pass | Alerts name enabling tools; guards non-destructive. |
| Settled + durable | Pass | Single-writer guards, invariants source-verified. |
| Repeatable + economical | Pass | Repeat planting/replant paths exist; no runtime proof. |

**Findings:** OAT-02, OAT-06, OAT-15.
