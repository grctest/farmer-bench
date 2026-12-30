# Stage 5 — Field conditions and wear

**Stage verdict: Fully functional (source-verified).** Mud/frozen/forced-site
multipliers, grounding, and the 5 L/h draw against a 70 L loader-family tank
all reach the blade. No runtime probe was performed.

Seed `1`, ruleset `realism_v1`, opening scenario `buildStartingState`, horizon
365 days.

## Requirement

`applyMachineWear`, `weatherWearMultiplier`, `machineGrounded` and
`GROUNDED_CONDITION` apply the published mud/frost/forced-site factors to
`skid_loader_blade`, and 5 L/h fuel from the loader's 70 L tank is debited
against the correct machine.

## Evidence matrix

| Gate | Status | Class | Exact source |
|---|---|---|---|
| Wear helper exists | pass | source-verified | `src/farmbench/engine/machinery.ts#applyMachineWear` |
| Wear formula | pass | source-verified | base `hours × wearFactor × 0.1`, capped at 5 points, condition floored at 0, `engineHours` incremented, `withRecomputedResale` applied |
| Weather multipliers | pass | source-verified | `weatherWearMultiplier`: mud (water fraction ≥ 0.85) ×2.5; frozen (temp < 2 °C or `freezing`) ×1.6; `trafficOverride` ×1.5 |
| Fuel terrain uplift | pass | source-verified | `terrainFuelUplift`: mud +0.15, frozen +0.05, forced site +0.10 |
| Context from the worked field | pass | source-verified | `workWeatherContext` reads the order's field soil `waterMm/fieldCapacityMm` and temperature (falling back to seeded weather) |
| Every bound/working machine wears | pass | source-verified | `createMachinerySystem` (`src/farmbench/engine/machinery-system.ts`) matches an order via `machineId`, `workingMachineId` or `workingHeaderMachineId`; the blade as implement and the loader as power unit both wear |
| Forced-site override | pass | source-verified | `trafficOverride` on the order flows to `workWeatherContext` and is priced as forced work |
| Grounding threshold | pass | source-verified | `GROUNDED_CONDITION = 40`; `machineGrounded(machine)` is `condition < 40`; `machineCapabilityVerdict` refuses `MACHINE_OUT_OF_SERVICE` with `enablingTool: 'repair_machine'`; the Night pass pauses an order that crossed the threshold |
| Fuel rate for loader family | pass | source-verified | `fuelRateLPerHour`: catalog `fuel_l_per_hour` is null for the blade → `FALLBACK_BURN_L_PER_H.loader = 5` |
| Fuel tank for the blade | pass | source-verified | `loaderFuelStamp` (`src/farmbench/tools/registry/machinery.ts`) stamps `fuelTankL: 70` / `fuelCapacityL: 70` (catalog `fuel_capacity_l` is null → `defaultFuelCapacityL('loader') = 70`) |
| Fuel debited to the bound power unit | pass | source-verified | `createMachinerySystem` draws `fuelBurnAgainstReserve` only when `isPowerUnit`; an attached blade wears but does not double-draw fuel. When the blade itself is the bound machine it draws from its own 70 L tank |
| Reserve floor | pass | source-verified | `FUEL_TANK_RESERVE_L = 5`; a dry tank pauses the order (`machine refuel — tank dry`) and activation returns `FUEL_EMPTY` (`refuel`) |
| Cold wear | pass | source-verified | `COLD_WEAR_MULTIPLIER = 4` folds into `wearFactor` when `isFreezingSeason` |
| Loader overload wear uplift | reachable only via direct engine calls | source-verified | `applyMachineWear` reads `loadT`/`ratedLoadT`; the public work-order path never supplies them (BLF-H1) |

## End-to-end trace

- **Exposed** — wear/fuel are engine state; the agent sees them through
  `get_machinery_status` (`mudWorkHours`, `weatherWearDeltaPct`, `fuelTankL`,
  `lowFuelReserve`) and the observation `infrastructure.machines` view.
- **Reachable** — every active order that includes the blade as the bound
  machine or the working implement produces a `lastProgressTick`/`lastProgressHours`
  pairing that the machinery tick reads.
- **Executed** — `createMachinerySystem` computes `weather`, `burnL`,
  `fuelDraw` and `wearFactor`, then calls `applyMachineWear` and persists the
  new condition/engine hours/tank level.
- **Effective** — the raised wear rate moves the blade's condition and therefore
  its resale and NAV; fuel burn debits the bound tank and the ledger-backed fuel
  purchase; grounding blocks work and binding.
- **Observable** — `machine:mud:*` alert (`get_field_status`), condition
  alert (`repair_machine`), `FUEL_EMPTY` / `machine refuel` gate.
- **Settled and durable** — condition, engine hours, `mudWorkHours`,
  `weatherWearDeltaPct` and `fuelTankL` are part of the persisted machine record
  and survive ticks/phases.
- **Repeatable** — the multipliers are pure functions of persisted field soil
  state and the order; replay is deterministic.

## Notes

- For a `construct` order on a self-propelled blade, the blade is the bound
  machine (not an implement), so it is the `isPowerUnit` and burns from its own
  70 L tank at 5 L/h. If a loader is bound with the blade attached, the loader
  burns and the blade only wears.
- No runtime probe was performed.
