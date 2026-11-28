# Stage 1 — Orientation

**Status: WORKS.** Tank level, diesel stock and burn inputs are reachable from tools.
*Evidence: source-verified + runtime-probed.*

`lat.md/machinery-labor.md#Fuel and logistics` promises burn, bulk tiers, the 5 L reserve
and delivery fees; `lat.md/scheduler.md#Scheduling loop` says the scheduler posts fuel
costs and gates completion. (committed-artifact)
`get_machinery_status` surfaces per-machine `fuelTankL`/capacity; `get_inventory` shows
diesel lots; `buildObservation` exposes capacity and a low-fuel-reserve observation built
by `machinery.ts#lowFuelReserveObservation:1200-1214`. The gate itself
(`scheduler/machine-capability.ts:252-264`) returns `FUEL_EMPTY` with `fuelTankL`,
`reserveL` and `enablingTool:'refuel'`. *source-verified.*

No burn forecast in the observation/capacity view (LOW, stage 7).
