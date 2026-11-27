# Stage 3 — Burn

Persona step: confirm `machineFuelBurnL` drives a real per-operation tank draw rather than a display number.

## Source-verified

`src/farmbench/engine/machinery.ts#machineFuelBurnL:1280-…` computes burn from operating hours, catalog rate (`fuelRateLPerHour`) and calibration/terrain uplift. Live caller: `src/farmbench/engine/machinery-system.ts#createMachinerySystem:347` for power units in the on-board regime (`machine.fuelTankL !== undefined`), after `roadHaulBurnL` override (338–351). The burn is applied via `fuelBurnAgainstReserve(machine.fuelTankL, burnL)` (356–363), which clamps at `FUEL_TANK_RESERVE_L` (machinery.ts:1221–1241) and returns `dry`/`lowReserve`; the resulting `fuelTankL` is written onto the machine on breakdown (404–406), dry (409–415) and normal (420–422) paths.

A dry tank pauses the work order with reason `machine refuel — tank dry` (`machinery-system.ts:466-477`). Non-regime implements burn through their tractor (`machine.fuelTankL === undefined` → no direct draw, fuel cost posted elsewhere).

## What works / what is broken

- **Works**: burn is a real state mutation on the machinery tick, tied to actual progressed hours, and can pause an order; `refuelTank` is called by the logistics tool (622, 709) rather than duplicated inline.
- **Broken / missing**: no runtime burn sequence was driven in this audit (blocker: requires a bound work order with progressed hours across phases); the burn mechanic is **source-verified** only. `get_work_order_resume` does not report the machine's tank level, so a dry paused order's recovery tool must be inferred from the `FUEL_EMPTY` verdict (stage 5).
- **Fix**: add a `fuelState` block (tank, reserve, usable, enabling tool) to `get_work_order_resume` (`tools/registry/scheduler.ts:1056`) for dry-tank pauses, so the agent can act without cross-referencing `get_machinery_status`.
