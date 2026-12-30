# 2. Capability and compatibility.

## Scope

The tank stores diesel; the water system supplies stock water. Verify `machineFuelBurnL` draws only from the persisted tank and a caller cannot refuel a machine from a free quantity, `waterSystemStatus` reports the real farmstead supply and freeze state, and the tank only accepts diesel.

## Evidence matrix

| Claim | Source | Evidence class | Result |
|---|---|---|---|
| Machine burn consumes the machine's persisted tank above the 5 L floor | `src/farmbench/engine/machinery.ts#machineFuelBurnL` → `fuelBurnAgainstReserve`; applied in `src/farmbench/engine/machinery-system.ts:412` | source-verified | Passes. `usable = max(0, before - 5)`; `dry` pauses the active work order |
| No free caller-supplied fuel quantity | `refuel` takes `litres` only as the *requested* amount; cost is `fill * quote`, cash/inventory must cover it | source-verified | Passes. `source='pump'` charges quote+20c; yard draws FIFO lots and schedules a prepaid delivery |
| Tank only accepts diesel | `yardDieselLitres` / `consumeDiesel` filter `lot.productId === 'diesel'`; deliveries write `productId: 'diesel'` | source-verified | Passes |
| Fuel delivery goes into the 2000 L tank | `orderYardFuel`/`refuel` check `YARD_TANK_CAPACITY_L`, but not the persisted structure | source-verified | **Partial**: capacity is a constant, not the structure (FTW-01) |
| `waterSystemStatus` reports real supply and freeze | `src/farmbench/engine/water-operations.ts:274`; supply = `reserve * (1-freeze) * min(pump, well) service` | source-verified + in-process | Passes for freeze and pump/well; **ignores structure condition except `<=0`** (FTW-02) |
| Water system cannot supply fuel / tank cannot water | There is no path that maps `water_system` to fuel or `fuel_tank` to stock water; `water` reserve lives on the herd | source-verified | Passes by construction — no code path exists to cross-use; no explicit rejection code (an out-of-scope call simply routes to the right tool) |
| Stock-water freeze derives from live weather | `waterFreezeFraction(weatherForRunDay(...).tMinC, heated)` in `waterSystemStatus` and `waterAvailabilityForHerd` | source-verified | Passes in the herd tick; observation readout is stale (FTW-06) |

## End-to-end trace

- **Exposed**: `refuel` (`machinery`, `M/A/E`) exposes `machineId`, `litres`, `source`, `grade`; `manage_water_ops` (`water`, `M/A/E`, action `trough`/`heater`/`status`) and `manage_livestock` (`action=water`) expose stock-water actions.
- **Reachable**: `refuel` is always listed; it requires a machine in `state.machinery` for the machine path or no id for the yard restock path. `manage_livestock water` requires an existing herd.
- **Executed**: `refuel` validates positive safe-integer litres and source ∈ {yard, pump}; on the yard path it draws diesel lots FIFO, rejects a contaminated/ungraded lot through `fuelLotExitGate`, posts the inventory expense, and schedules any shortfall. The machinery tick draws `machineFuelBurnL` from `machine.fuelTankL` and pauses a dry order.
- **Effective**: the burn is integer/hundredths litres off `fuelTankL`; the 5 L reserve is never crossed by `fuelBurnAgainstReserve`; the dry state pauses the work order. An over-reserve request cannot drain below 5 L.
- **Observable**: `lowFuelReserveObservation` publishes `lowReserve`/`alertCode`; `buildObservation.fuel` publishes yard diesel, per-machine reserve, pending deliveries, quote, fee, tiers.
- **Settled**: refuel posts `fuel_expense`/`inventory` or `fuel_expense`/`cash` once; a scheduled delivery posts `prepaid_expenses`/`cash` once and later `inventory`/`prepaid_expenses` once.
- **Repeatable**: `consumeDiesel` is FIFO and fail-closed on a contaminated lot; a caller cannot inject fuel value.

## Findings

- FTW-01 (Critical), FTW-02 (High), FTW-06 (Medium), FTW-11 (Low).

## Status

- Evidence class: `source-verified` + in-process source evaluation
- Runtime probe: not performed
- Outcome: **partially functional** — fuel compatibility is real; the tank structure is not authoritative for capacity, and water failure is under-signalled.
