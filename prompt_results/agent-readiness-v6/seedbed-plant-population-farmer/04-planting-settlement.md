# Stage 4 — Planting settlement (source-verified)

**Verdict: Partial.** Work-order creation, binding/queueing, once-only seed charge, stand creation and work-order completion are implemented on both paths; the zoned path carries none of the establishment terms, and the signed-programme seed SKU gate trusts a caller string on that path.

## Complete trace

| Gate | Current source | Evidence class |
|---|---|---|
| Public tool / action / schema | `plant_field` (`field-work.ts#287-366`, order 11, phase `'*'`, action `plant`) description: pass `machine_id` and `operator` to bind exactly those resources, omit both to auto-bind or queue, supplying only one is refused; `activate_work_order`, `pause_work_order`, `resume_work_order`, `cancel_work_order` (`scheduler.ts#schedulerToolEntries`) | source-verified |
| Registration / availability | `plant_field` no prereq/dry-run gate; scheduler lifecycle verbs in field_work/scheduler domains; `TOOL_BY_NAME` uniqueness; `providerVisibleTools` admission | source-verified |
| Handler | `createPlantingWorkOrder` → `createOperationWorkOrder` proposal → `maybeActivateCropWorkOrder(..., {requireRunnable:true})` (1661–1663); alias handlers `machineId`/`machine_id`, `operator`/`operatorId`/`operator_id` (`registry-work-orders.ts#activateCropWorkOrderCore` 2669–2728) | source-verified |
| Engine mutation | `activateOperationWorkOrder` re-derives `capacityResources`, checks machine/implement capability and certification; `bindRunnableCropWorkOrder` auto-binds free capable machine + operator or queues; `queueWorkOrder(order,'phase_capacity')` on pure capacity failure (2771–2783) | source-verified |
| Scheduler / Night caller | `runScheduler`: seed settlement at first bind (1440–1499), zone completion (1138–1177), whole-field `applyCropWorkOrderCompletion` (2689–2696) when not `deGated && deZoned`; `postWorkOrderCosts` charges fuel/wear | source-verified |
| Persisted state / invariants | `effectData.seedSettled` once-key (`markPlantingSeedSettled` 226–241); `extendedSystems.inputMarketSeedConsumption.workOrderIds` once-key (`input-market.ts#1489-1535`); work-order status `queued`/`active`/`reserved`/`complete`; `assertStateInvariants#assertWorkOrders` | source-verified |
| Observation / alert | result data carries `workOrderId`, `workOrderStatus`, optional `enablingTool: activate_work_order` (`withActivationView`); `buildObservation` surfaces proposed orders as `work_order` alerts naming `activate_work_order`, paused-operator alerts name `repair_machine` + `activate_work_order` | source-verified |
| Ledger / NAV | seed debit + cash/inventory credit posted once at booking for a bound order (`postPlantingSeedExpense` 587–625) or at first scheduler bind (1479–1495); `applyPlantCompletion` creates stand and valuation terms; `computeNav` values persisted stands | source-verified |

## Evidence matrix

| Claim | Source | Class | Result |
|---|---|---|---|
| Supplying both machine and operator binds exactly those resources | `registry-work-orders.ts#activateCropWorkOrderCore` 2670–2728 | source-verified | Pass |
| Omitting both auto-binds or queues; only one is refused with state rollback | `activateCropWorkOrderCore` 2677–2717 (`bindRunnableCropWorkOrder`; `VALIDATION_ERROR` removes the proposal) | source-verified | Pass |
| Seed charged only for a bound order | `isBoundWorkOrder` 107–111; `createPlantingWorkOrder` 1668–1682; `runScheduler` 1442–1445 (`seedSettled !== true`) | source-verified | Pass |
| No double charge across hooks | `seedSettled` + `inputMarketSeedConsumption.workOrderIds` + `hasLedgerOnceKey` | source-verified | Pass |
| `applyCropWorkOrderCompletion` → `createCropStand`, inventory debit, factors, status | `crop-completion.ts#1738-1827`, `#applyPlantCompletion` 950–1234 | source-verified | Pass (whole-field) |
| Zoned completion uses `applyZoneDECommit` → `plantZone` | `scheduler/index.ts#1167-1173, 2651-2686`; `crop-zone-commit.ts#922-973` | source-verified | Pass mechanically; **F-SP-04** on terms |
| Signed-programme seed SKU is engine-derived | whole-field 1312–1333; zoned 2088–2108 trusts `input['seedSkuId']`; activation re-check only with `seedLotId` (650–689) | source-verified | **Fail — F-SP-01** |
| Activation failure rolls back safely | capability refusals keep/remove proposal correctly (2732–2767); capacity failure queues rather than charges (2769–2783) | source-verified | Pass |
| Rejection codes specific and non-destructive | `INSUFFICIENT_FUNDS`, `INSUFFICIENT_INVENTORY` (enabling `order_input`), `FIELD_NOT_TRAFFICABLE`, `NO_CAPABLE_EQUIPMENT` (enabling `configure_machine`) | source-verified | Pass |

**Findings:** F-SP-04 (Critical), F-SP-01 (High). Fixes and regression scenarios in [findings-and-fixes.md](findings-and-fixes.md). Runtime was not re-probed.
