# Stage 5: Operation and capacity

**Stage verdict: Fully functional** (manual batch loop) — **source-verified**; no runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | One `manage_storage` entry admits `dry_batch`, `refuel_dryer`, `availableHours`, `lotId`, `structureId`. |
| Reachable | PASS | Works from the provisional 500 bu/h profile with no persisted dryer. |
| Executed | PASS | Handler plans, mutates lot/batch/tank, posts ledger; Night controller runs the same math when a dryer exists. |
| Effective | PASS | Integer bushels, gallons and cents; dry-matter conserved; capacity ceiling throttles throughput. |
| Observable and recoverable | PASS/partial | `NO_DRYER_FUEL` code + refuel action exist, but provider schema omits `amountCents` (GD-REFUEL-SCHEMA). |
| Settled and durable | PASS | Batch id once keys block double fuel/fee posting; `assertDryingBatchState` validates persistence. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run; controller repeat gated by GD-CTRL. |

## Complete trace

- **Public tool/action + schema.** `manage_storage`/`dry_batch` (`storage.ts#1151-1480` full path, #1481-1700 overflow path); `refuel_dryer` action (#2397-2399 → `refuelDryer` #635-708). Schema keys from `input-schema-fallbacks.json#manage_storage`.
- **Capacity arithmetic.** `planDryerBatch` (`drying.ts#1095-1188`) computes `effectiveHours = min(availableHours, MAX_DRYER_BUSHELS_PER_CALL / capacity)` with `MAX_DRYER_BUSHELS_PER_CALL = 500 × 10 = 5000` (#379-380); `acceptedBu = min(qty, capacity × effectiveHours)`, `dryingHours = acceptedBu / capacity`, `overflowBu = qty - acceptedBu`. `dryerBatchHours` (#975-990) and `dryerBatchFuelGallons` (#1015-1034) are the shared arithmetic; `MAX_DRYER_BUSHELS_PER_CALL` is engine-owned, not caller input.
- **Fuel arithmetic.** `estimateDrying` (#483-489) computes `fuelGallons = qty × pointsRemoved × 0.02 gal/bu/point` (calibrated midpoint). `DRYER_LITRES_PER_GALLON = 3.785411784` (#1037); `dryerFuelCostCents` (#1046-1052) prices whole litres at `fuelDeliveryCostCents`. `lat.md/crop-operations.md#35` confirms dry-matter conservation `output = qty × (100 - moisture)/(100 - target)` and the 5000 bu ceiling.
- **Handler mutation.** Whole-batch path dries via `dryGrainLot` (#1310), rounds to whole bushels and re-prices at pre-dry unit price (#1313-1327), stamps heat damage if `heatShare > 0` (#1344-1359), checks fuel/cash non-destructively (#1361-1391), records the batch (`recordDryingBatch` #1120-1149 → `recordFinishedDryingBatch` drying.ts#309-338), and posts fee + fuel behind `dryerBatchFeeOnceKey`/`dryerBatchOnceKey` (#1400-1436). Overflow path (#1481+) dries only `acceptedBu` and merges the rest at original moisture (#1572-1590).
- **Idempotency / rollback.** A replayed batch id hits `hasLedgerOnceKey` and returns `replayed: true` with unchanged state (#1400-1406); a fuel or cash shortfall returns the original `state` object unchanged (#1365-1391). No partial posting.
- **Metered tank.** `withDryerFuelBurned` (`storage.ts#600-609`) decrements a persisted tank and floors at 0; `refuelDryer` buys whole litres against a cash budget via binary search (`dryerFuelLitresForBudget` #617-626) and posts one `fuel_expense`/`cash` line (#680-707).
- **Scheduler/Night caller.** `automation-effects.ts#autoGrainDrying` (781-999) shares one Night operating window across all wet lots, uses `planDryerBatch`/`dryerBatchFuelGallons`, records batches, posts one once-keyed `fuel_expense`/cash entry (#949-962) and burns the tank (#969-986). `runNightAutomations` executes it only for a rule-bound, powered controller.
- **Persisted state / invariants.** `FarmState.dryingBatches` bounded at 24 (`drying.ts#87`); `assertDryingBatchState` (#347-369) rejects duplicates/missing lots/out-of-bounds; called by `assertStateInvariants` (#235) and dispatcher (#1620).
- **Evidence class:** source-verified.

## Entity-specific checks

- Hours/gallons/cents agree with capacity and fuel/point? **Yes** — shared helpers, root-trust ignored args.
- 500 bu/h ceiling throttles throughput? **Yes** — `MAX_DRYER_BUSHELS_PER_CALL`.
- Controller runs same math? **Yes** when reachable (GD-CTRL).
- Idempotent completion? **Yes** via ledger once keys.
- Interrupted batch rolls back moisture/fuel honestly? **Yes** — shortfall paths return unchanged state.
- Fuel can be refilled? **Mechanically yes**, but provider schema lacks `amountCents` (GD-REFUEL-SCHEMA) and no dryer exists by default (GD-06).

## Findings

- **GD-REFUEL-SCHEMA — Medium** — refuel recovery not invocable from the advertised schema.
- **GD-06 / GD-CTRL — High** — tank/meter and controller require an unreachable asset.
- **GD-FUEL-UNIT — Low** — plan litres vs settled gallons.

Back to the [pack index](../README.md).
