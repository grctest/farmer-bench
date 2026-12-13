# Stage 2 - Capability and compatibility

Verdict: **Partially functional** (source-verified). Finding **FS-01** (High).

## Claim under test

The tank stores diesel; the water system supplies stock water. `machineFuelBurnL` draws only from the persisted tank and a machine cannot refuel from a caller-supplied free quantity; `waterSystemStatus` reports real supply and freeze state; the tank accepts only diesel. A delivery must go into the tank that owns the 2,000 L capacity, and the water system cannot fuel or the tank water.

## Trace

| Claim | Evidence | Class |
|---|---|---|
| Fuel from persisted stock | `refuel` (`machinery-logistics.ts` 1030-1165) draws diesel inventory lots FIFO; caller litres are bounded by the machine tank and yard stock | source-verified |
| Caller free quantity refused | `consumeDiesel` debits inventory; the yard source cannot exceed `yardDieselLitres`; shortfall is ordered, not minted | source-verified |
| Water status | `src/farmbench/engine/water-operations.ts#waterSystemStatus` 272-320 reads the `water_system` structure condition, pump asset factor, weather freeze and herd reserve | source-verified |
| Freeze | `src/farmbench/engine/livestock-reserves.ts` `waterFreezeFraction` 102-116 (0 above 0 C, 0.25-1 below, 0 when heated) | source-verified |
| Diesel-only tank | Diesel lots are the only inventory stamped `fuel_tank`; fuel lot exits enforce grade/contamination (`fuelLotExitGate`) | source-verified |
| Delivery capacity | `refuel` checks `yardAfter + pendingIncoming + shortfall > YARD_TANK_CAPACITY_L` -> `TANK_CAPACITY` (machinery-logistics.ts 1040-1055) | source-verified |
| Cross-use gate | Water is not an inventory fuel; fuel is not a water reserve. `refuel` requires diesel lots, stock water reads herd reserves + the water structure. | source-verified |

## FS-01 (High): yard fuel capacity and condition are constants, not the persisted tank

The capacity gate uses `YARD_TANK_CAPACITY_L = 2000` (`machinery.ts` 1455) instead of `state.structures.fuel_tank.capacity`, and never reads the tank's condition. Delivery at Night stamps every diesel lot with `storageStructureId: 'fuel_tank'` (`machinery-system.ts#deliverDueFuel` 1150-1210) without checking that the structure still exists or is serviceable.

Reachable failure: empty the 1,000 L opening diesel into machine tanks, sell the fuel tank (permitted once no inventory/in-transit fuel remains - `structures.ts` `structureInUse` 76-115), then call `refuel` with a yard shortfall. The capacity check passes (constant 2,000), a delivery is scheduled, and on the next morning a diesel lot referencing the missing `fuel_tank` is appended; `assertStorageAssignments` (`state/invariants.ts` 748-835) then throws `inventory lot ... references missing storage fuel_tank`, which is a harness-level failure. A tank at condition 0 behaves identically to a sound one.

Fix: resolve the `fuel_tank` structure (existence, condition via `structureProvidesService`, persisted capacity) in both `refuel` and `deliverDueFuel`; refuse with a specific code and `enablingTool` when absent or failed; cap deliveries at its capacity. Positive regression: after selling the tank, `refuel` refuses before scheduling. Negative: a sound tank accepts a delivery up to 2,000 L and refuses 2,001.

## Notes

- The machine-side tank and the 5 L reserve are separate from the yard tank and are correctly persisted on the machine.
