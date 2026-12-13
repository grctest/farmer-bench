# Stage 4 - Reserve floor

Prompt stage 4: is `FUEL_TANK_RESERVE_L` consumed by burn/refuel/gating, or just
a dead constant?

## What works - it is a real floor with five consumers

`FUEL_TANK_RESERVE_L = 5` (`src/farmbench/engine/machinery.ts:1461`) is read by:

1. **Burn cap**: `fuelBurnAgainstReserve` never burns below it and reports
   `dry` when the request exceeds the usable litres
   (`machinery.ts:1562-1582`), used by the machinery tick
   (`machinery-system.ts:416-430`) and the TMR path (`inputs.ts:986-1000`).
2. **Dispatch gate**: `machineCapabilityVerdict` refuses `fuelTankL <= 5` with
   `FUEL_EMPTY`, `reserveL` and `enablingTool: 'refuel'`
   (`scheduler/machine-capability.ts:293-305`), and the verdict gates
   `capableMachineIds` in dispatch (`scheduler/index.ts:1203-1222`).
3. **Refuel readout**: the tool reports `fuelReserveL` and `usableL`
   (`machinery-logistics.ts:1018-1021`, `1194-1200`).
4. **Low-reserve observation/alert**: `lowFuelReserveObservation`
   (`machinery.ts:1538-1554`), surfaced in the observation fuel block
   (`observe.ts:228-254`) and the reserve notice
   (`machinery-system.ts:2371`).
5. **Fuel-buffer constraint**: `governingConstraintForWorkOrder` reports the
   `fuel-buffer` kind at the reserve (`scheduler/capacity.ts`).

So the constant is not dead.

## What is broken or missing

- **The floor is only enforced as a *cap*, not as a *precondition* on the active
  path.** A tank at 5.1 L passes the dispatch gate and works a full phase
  (FR-02); the draw is capped, but the order is not refused until the next
  tick's pause. The reserve is therefore a floor for the *tank*, not a gate on
  *work*.
- **No refuel trigger at the floor.** The low-reserve flag is advisory; nothing
  refuses a resume or an active order because of it (FR-03).

## Fix

- Make the reserve a work gate: refuse progress when `fuelTankL - requiredBurn
  <= FUEL_TANK_RESERVE_L`, with `refuel` as the enabling tool, instead of
  silently capping the draw (FR-02).
- Surface the same gate in `get_work_order_resume` (FR-03).
