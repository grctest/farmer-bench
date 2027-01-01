# Stage 3 — Yard and machine reserves

Verify yard capacity (including incoming), machine capacity, the 5 L unreachable
reserve, `TANK_FULL`/`TANK_CAPACITY` refusals, and whether any yard reserve floor
exists.

## Evidence matrix

| Gate | Finding | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | Capacities are published in `observation.fuel`: `yardCapacityL: 2000`, per-machine `reserveL: 5`; `get_machinery_status` publishes `fuelReserveL`, `usableFuelL`, `lowFuelReserve`, `fuelCapacityL` | `src/farmbench/engine/observe.ts#buildObservation` (fuel block); `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` (`get_machinery_status`) | source-verified |
| Reachable | `get_observation`/`get_machinery_status` are `*`; `refuel` is `M/A/E` | `src/farmbench/tools/registry.ts#availableToolsForState` | source-verified |
| Executed | Yard in the no-machine `refuel` path: rejects when `onHand + incoming + litres > 2000` with `TANK_CAPACITY`. Machine fill: if `capacity - tankBefore <= 0` returns `TANK_FULL`; otherwise `fill = min(litres, space)` and `refuelTank` clamps. Yard shortfall checks `yardAfter + pendingIncoming + shortfall > 2000` again. | `src/farmbench/tools/registry/machinery-logistics.ts#orderYardFuel`, `#refuelToolEntry`, `#pendingFuelLitres`; `src/farmbench/engine/machinery.ts#YARD_TANK_CAPACITY_L`, `#FUEL_TANK_RESERVE_L`, `#refuelTank` | source-verified |
| Effective | Incoming `fuel_delivery` quantity is added to on-hand before comparing to the 2000 L yard cap. Machine reserve is enforced in `fuelBurnAgainstReserve`: `usable = max(0, before - 5)`, `appliedBurn = min(requested, usable)`, `dry = requested > usable`. `machineCapabilityVerdict` refuses `fuelTankL <= 5` with `FUEL_EMPTY`. | `src/farmbench/tools/registry/machinery-logistics.ts#pendingFuelLitres`; `src/farmbench/engine/machinery.ts#fuelBurnAgainstReserve`; `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` | source-verified |
| Observable | `lowFuelReserveObservation` sets `lowReserve`/`alertCode: FUEL_RESERVE_LOW`; machinery-system writes `NOTICE-FUEL_RESERVE_LOW-...` once per machine-day; observation publishes `lowReserveCount` and `usableFuelL`. | `src/farmbench/engine/machinery.ts#lowFuelReserveObservation`; `src/farmbench/engine/machinery-system.ts#applyFuelReserveNotices`; `src/farmbench/engine/observe.ts` | source-verified |
| Settled / durable | Yard and machine litres are persisted on `inventory` lots and `machinery.machines[].fuelTankL`; invariants assert `fuelTankL` is finite and `<= fuelCapacityL` (`assertStateInvariants`). No yard cap invariant exists. | `src/farmbench/engine/state/invariants-foundation.ts` (~329) | source-verified |
| Repeatable | Rejection paths return updated state unchanged (no cash, no schedule); retry after freeing capacity works. | `orderYardFuel`; `refuelToolEntry` | source-verified |

## Enforceable yard reserve floor

**None exists.** There is no `YARD_TANK_RESERVE_L` or any yard reserve check in
`src/farmbench`. The only reserve floor is the per-machine
`FUEL_TANK_RESERVE_L = 5`, enforced on machine draws and eligibility. The
2,000 L yard tank can be drawn to 0 by `refuel` with a machine id. Do not assume
a yard floor when planning; the agent must enforce its own reserve policy.

## Edge checks

- Yard cap counts *all* diesel inventory (`yardDieselLitres` filters product
  `diesel` across storage structures), including lots minted by `order_input`.
- The machine-fill yard branch takes `fill = min(litres, space)` first, then
  schedules a delivery for `fill - fromYard`; a request larger than the machine
  space does not over-order.
- `TANK_FULL` refuses when the machine tank is full even for a pump load;
  switching grade requires burning fuel first (the message says so).

## Verdict for this stage

**Fully functional** for the `refuel`/yard/machine capacity rules
(source-verified). The absent yard reserve floor is undocumented intent, not a
defect: no yard floor is promised by the docs and none is enforced.

### Post-remediation status (2026-12-31)

**Fully functional.** The yard 2,000 L capacity is now also enforced by the
shared invariant `assertYardDieselCap` (F-12).
