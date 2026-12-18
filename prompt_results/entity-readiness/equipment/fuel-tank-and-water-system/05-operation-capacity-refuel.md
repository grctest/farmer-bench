# Stage 5 — Operation, capacity and refuelling

**Stage verdict: Partially functional** (burn, reserve and delivery settlement are live; yard capacity is not the persisted tank — FS-YARD-CAPACITY).

## Public tool / action and schema

- `refuel` (`src/farmbench/tools/registry/machinery-logistics.ts`, domain `machinery`, phase `M/A/E`); provider schema admits `machineId`, `machine_id`, `litres`, `grade`, `source`, `conditionGain`-style handler args via the generated closed schema (`src/farmbench/tools/input-schema-fallbacks.json`).
- `manage_water_ops action:'trough'|'heater'` for stock-water operation; `manage_livestock action:'water'` is the consumer.

## Handler → engine mutation → persisted state

- Each work-order pass computes burn with `src/farmbench/engine/machinery.ts#machineFuelBurnL` and debits the persisted machine tank through `src/farmbench/engine/machinery.ts#fuelBurnAgainstReserve` (integer/2-decimal litres, floored at 5 L); `src/farmbench/engine/machinery-system.ts#createMachinerySystem` lines ~402–420 set `dry`/`lowReserve`, pause the order on a dry tank and skip wear/hours for that pass.
- `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` returns `FUEL_EMPTY` at/below the reserve; `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` re-derives that verdict before binding, and `src/farmbench/engine/scheduler/capacity.ts#capabilityConstraint` maps it to `fuel-buffer` so a dry tank actually stops or throttles field work (not just a label).
- `src/farmbench/tools/registry/machinery-logistics.ts#scheduleFuelDelivery` queues a dated next-morning item and posts `prepaid_expenses`/`cash` once with `uniqueNoticeId` ids; `src/farmbench/engine/machinery-system.ts#deliverDueFuel` checks `inventory.some(lot.id === order.inventoryLotId)` before posting `inventory`/`prepaid_expenses` and creating the diesel lot — the delivery cannot be claimed twice; a machine refuel that fails the horizon check returns the original `state` (`LIMIT_REACHED`) so no partial mutation is committed.
- Water operation: `src/farmbench/engine/water-operations.ts#checkStockWater` records a bounded `TROUGH-<year>-<day>-<herd>` record and posts only a priced ice-breaking round when frozen; `installTroughHeater` posts `repairs` once per herd and marks `waterQuality.heated`.
- Rejection paths leave state/cash untouched: `TANK_FULL`, `TANK_CAPACITY`, `INSUFFICIENT_FUNDS`, `VALIDATION_ERROR`, `LIMIT_REACHED` all return the caller's `state` reference unchanged.

## Scheduler / Night caller

`src/farmbench/engine/tick.ts#runTick` canonical order runs `scheduler` then `machinery` then `finance` then `observation`; `#deliverDueFuel` runs on the morning phase; work-order fuel/wear costs post in `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts` from `dieselQuoteCentsPerL`/`deliveredFuelPriceCentsPerL` (state-derived).

## Observation / alert / ledger / NAV

`buildObservation.fuel` publishes per-machine `usableFuelL`, `lowReserve`, `alertCode`, yard litres and reserve; `FUEL_RESERVE_LOW` notices are once-per-day/machine; `STOCK_WATER_FROZEN` notices carry the enabling tool `manage_water_ops` / `manage_livestock`. Ledger posts once per consumption/delivery via balanced entries and once-keys.

## Exact source symbol

`src/farmbench/engine/machinery.ts#machineFuelBurnL`/`#fuelBurnAgainstReserve` · `src/farmbench/engine/machinery-system.ts#createMachinerySystem`/`#deliverDueFuel` · `src/farmbench/tools/registry/machinery-logistics.ts#refuel`/`#scheduleFuelDelivery` · `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict`.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| Integer/2-decimal litres debited from persisted tank | source-verified | `#fuelBurnAgainstReserve`, `#createMachinerySystem` | Pass |
| 5 L reserve refusal gates work orders | source-verified | `machine-capability.ts#machineCapabilityVerdict`, `capacity.ts#capabilityConstraint` | Pass |
| Delivery is dated, not instant | source-verified | `#scheduleFuelDelivery` → `#deliverDueFuel` | Pass |
| Delivery cannot be double-claimed | source-verified | `#deliverDueFuel` lot-id check | Pass |
| Rejected operation leaves levels and cash unchanged | source-verified | handler early returns use original `state` | Pass |
| Capacity respects persisted tank | source-verified | `machinery-logistics.ts` uses `YARD_TANK_CAPACITY_L` | **Fail — FS-YARD-CAPACITY** |

Back to the [pack index](README.md).
