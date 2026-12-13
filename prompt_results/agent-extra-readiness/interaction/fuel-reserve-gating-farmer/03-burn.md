# Stage 3 - Burn

Prompt stage 3: does `machineFuelBurnL` drive a real per-operation tank draw
rather than a display number?

## What works

- `machineFuelBurnL` (`src/farmbench/engine/machinery.ts:1621-1650`) is a pure
  formula: hours x L/h x (1 + calibration + terrain + quality uplift), rounded
  to 0.01 L.
- It has two live uses:
  - the **scheduler cost** path: `workOrderFuelBurnL`
    (`engine/machinery-system.ts:894-941`) is called at
    `engine/scheduler/index.ts:2477-2495` to size the ledger charge;
  - the **physical draw** path: `engine/machinery-system.ts:416` computes
    `burnL`, then `fuelBurnAgainstReserve` (`machinery.ts:1562-1582`) caps it at
    the usable litres above the 5 L reserve and writes `fuelTankL` back on the
    machine (`machinery-system.ts:430`, `518-522`).
- The tank is also the gate: `machineCapabilityVerdict` refuses a tank at or
  below the reserve (`scheduler/machine-capability.ts:293-305`), and the
  machinery pass pauses an active order whose draw hits the reserve
  (`machinery-system.ts:598-606`).
- Implements without a tank draw from the bound tractor (`workOrderFuelBurnL`
  doc, `machinery-system.ts:880-893`), and a machine with no fuel basis burns 0
  rather than minting diesel.

## What is broken or missing

1. **The posted burn can exceed the physical draw (FR-02).** The scheduler
   charges for the full theoretical `burnLitres` while the later machinery pass
   applies at most `tankBefore - 5 L`. With a tank at 5.1 L the dispatch gate
   passes (`> FUEL_TANK_RESERVE_L`), the order works a full phase, the ledger
   is charged for the full litres, and the tank only drops to 5.0 L. The
   correct pattern already exists in the TMR path, which posts
   `fuelDraw.appliedBurnL` and refuses when dry
   (`tools/registry/inputs.ts:972-1025`).
2. **The two burn computations are separate**: the scheduler recomputes from
   `workOrderFuelBurnL` (after the order progressed) while the machinery pass
   recomputes independently. They agree on inputs today, but nothing shares the
   result, so a future uplift change could make the charge and the draw differ
   even without the tank cap.

## Fix

- Return the applied tank draw from the machinery pass (or move the draw before
  the charge) and post `appliedBurnL`, refusing to progress the order when
  `dry` - matching `inputs.ts:1002-1025` (FR-02).
- Keep one burn authority: have the scheduler consume the machinery pass's
  drawn litres via the order's `lastProgressTick` record instead of recomputing.
