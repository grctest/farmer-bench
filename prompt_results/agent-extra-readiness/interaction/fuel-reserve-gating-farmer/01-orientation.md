# Stage 1 - Orientation

Prompt stage 1: do `get_machinery_status`, `get_inventory` and
`buildObservation` show tank level, capacity, diesel stock and burn forecast?

## What works

- The observation carries a fuel block: yard diesel litres, per-machine tank,
  reserve, usable litres, low-reserve flag and alert code, the diesel quote and
  `enablingTool: 'refuel'` - `src/farmbench/engine/observe.ts:228-254`
  (`lowFuelReserveObservation`, `engine/machinery.ts:1538-1554`).
- `get_machinery_status` publishes the fuel/cold regime per machine, including
  `coldExposureApplicable` and winter grade state
  (`tools/registry/machinery.ts:655-810`; `fuelTankL` in the observation
  `observe-views.ts:4504-4506`).
- `get_inventory` lists diesel lots with quantity, grade and contamination
  stamps; the fuel exit gates read the same lot fields
  (`engine/fuel-pricing.ts:60-130`).
- The `refuel` tool returns tank after fill, reserve, usable litres and the
  effective cents per litre (`tools/registry/machinery-logistics.ts:1170-1205`,
  `1010-1030`).
- Dry-tank recovery is surfaced where it matters: paused orders with
  `machine refuel` reasons are rendered with `refuel` as the enabling tool
  (`observe-views.ts:4281-4317`), and the work-order resume forecast lists the
  pause reason (`tools/registry/scheduler.ts:255-275`).

## What is broken or missing

1. **No burn forecast on the observation.** The fuel block gives current litres
   and a price, but not the litres the next order/phase would need. The booking
   tools can compute it (`workOrderFuelBurnL`, `machinery-system.ts:894-941`),
   yet no read surface projects it per machine.
2. **`get_work_order_resume` is fuel-blind.** Its output has no tank, reserve or
   dry-fuel recovery field (`tools/registry/scheduler.ts:1161-1225`), and its
   decision context has no fuel gate (`resumeContextFor`, `1530-1549`), even
   though the prompt lists it as the pre-commit surface for fuel state.
3. **Reserve state is reported, but the two-account fuel cost is not.** The
   observation cannot show that refuelling and burning both post fuel expense
   (FR-01); the ledger view is the only place it appears.

## Fix

- Add `burnForecastL` per machine (and `requiredForNextOrderL`) from
  `workOrderFuelBurnL` using the queued order's operation and hours.
- Add `fuelTankL`, `reserveL`, `usableL`, `dry` and `enablingTool: 'refuel'` to
  `get_work_order_resume` and gate the decision on it (FR-03).
- Once FR-01 is fixed, expose one fuel account (or a note) so the ledger read is
  interpretable.
