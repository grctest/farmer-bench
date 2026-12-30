# 3. Planting execution

**Scope:** `plant_field` (`*`) with real seed units, machine and operator; trace proposed / queued /
active states, `activate_work_order`, seed inventory consumption, establishment factors, intended
planting day and scheduler completion. A booked order must not pay for seed while unexecutable, and a
queued order must not consume the same seed twice when activated.

**Evidence baseline:** `source-verified`; seed none; ruleset `realism_v1`; opening canonical
`createOpeningState`; horizon 365 days. No dispatcher probe.

## Evidence matrix

| Check | Exact symbol / tool | Evidence class | Result |
|---|---|---|---|
| Public tool | `plant_field` (order 11, `field_work`, `*`), `activate_work_order` (order 12, `scheduler`, `M/A/E`) | source-verified | Pass |
| Schema admits seed units, machine, operator, replant, zones | `schemaWithExtraArgs` built from `fallbackArgKeysFor('plant_field')` + `ZONE_SCOPE_PROPERTIES`; closed | source-verified | Pass |
| Seed must be real inventory | `requireSeedInventoryForPlantOrder` gate before `maybeActivateCropWorkOrder` | source-verified | Pass |
| Bound order pays seed once | `isBoundWorkOrder` (`active`/`reserved`) → `consumeSeedInventoryForPlantOrder` + `postPlantingSeedExpense` | source-verified | Pass |
| Queued order does not pay and is not double-charged | `QUEUED` skips consumption; scheduler `runScheduler` consumes once at bind; `inputMarketSeedConsumption.workOrderIds` idempotency returns `ALREADY_CONSUMED` | source-verified | Pass |
| Seed settled idempotency | `seedSettlementRequired` / `seedSettled`; `markPlantingSeedSettled`; scheduler stamps `seedSettled:true` after posting | source-verified | Pass |
| Establishment factors | `plantingSeedbedAssessment`, `populationFactor` (20% floor), `seedQuality = min(1, predictedSeedQuality * rotationQuality)`, `failedStandRisk` | source-verified | Pass |
| Intended planting day | `completedClock.day` → `createCropStand({plantingDay: completedClock.day})` (run day) | source-verified | Pass |
| Scheduler completion | `applyCropWorkOrderCompletion` / `applyPlantCompletion` actualizes the stand and seed-lot identity | source-verified | Pass |
| `activate_work_order` re-derives capacity and capability | `activateOperationWorkOrder` + `machineCapabilityVerdict` | source-verified | Pass |
| Replant flag gating | `replanting` requires failed stand or `replantRecommended`; else `FIELD_OCCUPIED` | source-verified | Pass |
| Final-planting override rejected | both `createPlantingWorkOrder` and `createZonedPlantingWorkOrder` return `VALIDATION_ERROR` on `finalPlantingOverride` and never store it (V28-01 fixed) | source-verified | Pass |

## Complete trace

1. **`plant_field` handler** (`registry/field-work.ts:255`) validates field existence, perennial
   block, pasture occupancy, fish pond, energy site (via `createOperationWorkOrder`), crop catalog,
   prevented-planting encumbrance, interseed, unsupported lifecycle, unpriced crop, contractor
   booking, variety, seed population, seed programme SKU, `finalPlantingOverride` (rejected),
   implementation weight/tyre bounds, trafficability and frost.
2. **Creation** — `createPlantingWorkOrder` (legacy) / `createZonedPlantingWorkOrder` (zoned).
   - Computes `seedUnits`, `populationFactor`, `seedCostCents`, `varietyEffect`, `seedLotId`,
     `seedQuality`, `seedSettlementRequired`, `seedInventoryRequired`, `seedExpenseCents`,
     `seedFrostGated`, `failedStandRisk`, `frostStandFailed`, `replant`.
   - Persists the order via `createOperationWorkOrder` (status `proposed`).
   - **Gate:** `requireSeedInventoryForPlantOrder` before any activation; missing seed returns
     `INSUFFICIENT_INVENTORY` with `enablingTool: 'order_input'` and leaves state unchanged.
3. **Activation** — `maybeActivateCropWorkOrder(args, context, proposed, {requireRunnable:true})`.
   - Caller supplied both `machine_id`+`operator`: `activateOperationWorkOrder` verifies capability,
     fuel, operator qualification and capacity; `OK`/`QUEUED` proceeds; capability gates
     (`IMPLEMENT_INCOMPATIBLE`, `NO_CAPABLE_EQUIPMENT`, `CROP_SCOPE_MISMATCH`) reject; pure capacity
     pressure queues (`queueWorkOrder(order,'phase_capacity')`).
   - Caller supplied neither: `bindRunnableCropWorkOrder` scans free delivered serviceable machines
     and free qualified operators, tries `activateOperationWorkOrder`, otherwise queues; an absent
     fleet returns `NO_CAPABLE_EQUIPMENT`.
   - Supplying only one of machine/operator is refused with `VALIDATION_ERROR`.
4. **Seed charge** — `isBoundWorkOrder(result)` true (`active`/`reserved`) → `consumeSeedInventoryForPlantOrder`
   (removes matching seed lots and records `workOrderId` on `inputMarketSeedConsumption`) and
   `postPlantingSeedExpense` (`seed` debit, `cash`/`inventory` credit), then `markPlantingSeedSettled`.
   A `QUEUED` order pays nothing here.
5. **Scheduler** — `runScheduler` (`engine/scheduler/index.ts`) reserves/activates queued orders;
   for an un-settled plant it calls `consumeSeedInventoryForPlantOrder` (idempotent by work-order id),
   posts the expense once, and stamps `seedSettled:true`. A seed shortfall emits
   `SEED_INVENTORY_SHORTFALL` with `enablingTool:'order_input'` and leaves the order queued.
6. **Completion** — `applyCropWorkOrderCompletion` → `applyPlantCompletion`:
   - `plantingJanDay = janDayOfYearFromRunDay(completedClock.day)`;
   - `plantingFitness = calibratedPlantingYieldFactor(...) × herbicide carryover × unharvested carryover`;
   - `finalPlantingCoverage` → `void_uninsured` applies `FINAL_PLANTING_VOID_FACTOR = 0.7`;
   - `createCropStand({plantingDay: completedClock.day, ...})` sets `predictedFloweringDay`,
     `emergedPlantsPerAcre` baseline, `cumulativeQuality: 1`.
7. **Persisted state/invariants:** `WorkOrderState` and `cropStand` are covered by
   `assertCoverageInvariants`, `boundMachineIds`, `boundOperatorIds`, `assertStateInvariants`.
8. **Observation:** `get_work_orders` shows status and `seedSettled`; `get_field_status` shows the
   planted stand; `get_action_capacity` and `CAPACITY_SHORTFALL` / `WORK_ORDER_REASSIGNED` notices.
9. **Ledger/NAV:** seed expense posts once; growing crop enters NAV via
   `growingCropValueCents` using the stand's cumulative quality.

## Stage verdict

**Functional in source.** Bound-vs-queued seed consumption is single-write and work-order idempotent.
