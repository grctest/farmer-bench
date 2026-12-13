# Stage 3 - Yard and machine reserves

Source-only: no probe. Claims **source-verified**.

| Check | Source-verified behaviour |
| --- | --- |
| Yard capacity includes incoming | `orderYardFuel` / `refuel` check `onHand + pendingIncoming + litres > YARD_TANK_CAPACITY_L (2,000)` -> `TANK_CAPACITY` with on-hand, incoming and requested litres. `pendingFuelLitres` sums `fuel_delivery` scheduled items. |
| Machine capacity | `capacity = machine.fuelCapacityL ?? catalogCapacity ?? defaultFuelCapacityL()`; `TANK_FULL` when no space (a winter-grade swap is allowed when full). |
| 5 L unreachable reserve | `FUEL_TANK_RESERVE_L` 5; `fuelBurnAgainstReserve` reports `dry` when the tank cannot cover the burn above reserve; `lowFuelReserveObservation` publishes usable litres. |
| Enforceable yard reserve floor | **None exists**: the yard is plain litres with no reserve constant or gate; only the machine tank has the 5 L floor. The persona should not assume a yard floor. |
| `TANK_CAPACITY` vs `TANK_FULL` | Yard overflow is `TANK_CAPACITY`; a full machine is `TANK_FULL`. Both non-destructive. |

Evidence matrix: Exposed pass, Reachable pass, Executed pass, Effective pass, Observable pass, Settled n/a, Repeatable pass.

Stage verdict: **fully functional** with the documented absence of a yard reserve floor.
