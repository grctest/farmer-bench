# Stage 5 — Field conditions and wear

**Verdict: Fully functional for wear and fuel; loader overload/tip energy is
dead (SLB-H1).** Evidence class: `source-verified`.

## What is checked

`applyMachineWear`, `weatherWearMultiplier`, `machineGrounded` and
`GROUNDED_CONDITION` apply published mud/frost/forced-site factors to
`skid_loader_bucket`, and 5 L/h fuel from the loader's 70 L tank is debited
against the correct machine.

## Trace

| Element | Detail | Evidence |
|---|---|---|
| Weather context | `src/farmbench/engine/machinery-system.ts#workWeatherContext` builds `{ waterFraction, temperatureC, trafficabilityReason, trafficOverride }` from the field soil and seeded weather; waterFraction = `waterMm / fieldCapacityMm` | source-verified |
| Mud factor | `weatherWearMultiplier`: `waterFraction ≥ 0.85 → ×2.5` (`MUD_WEAR_MULTIPLIER`) | source-verified |
| Frost factor | `freezing` or `temperatureC < 2 → ×1.6` (`FROZEN_WEAR_MULTIPLIER`); `COLD_WEAR_MULTIPLIER = 4` is the `wearFactor` base when freezing | source-verified |
| Forced-site | `trafficOverride: true → ×1.5` (`FORCED_WORK_WEAR_MULTIPLIER`) and `terrainFuelUplift` +0.10 | source-verified |
| Wear | `src/farmbench/engine/machinery.ts#applyMachineWear`: `baseWear = hours × wearFactor × 0.1`, capped at 5 points/tick, multiplied by weather and overload uplift; condition floors at 0; `engineHours += hours`; recomputes resale via `withRecomputedResale`; records `mudWorkHours`/`weatherWearDeltaPct` | source-verified |
| Overload energy | `loaderOverloadWearUpliftPct(loadT, ratedLoadT)` is passed only when `loadT`/`ratedLoadT` are supplied; no tool stamps `order.actualLoadT`, so the bucket's overload uplift, `loaderTipHazardPct`, `loaderHazardFires` and `loaderLiabilityCents` are unreachable (SLB-H1) | source-verified |
| Grounding | `machineGrounded(machine) = condition < GROUNDED_CONDITION (40)`; `machineWorkRateFactor` returns 0 below 40; machinery system pauses the bound order and emits `MACHINE_GROUNDED` | source-verified |
| Fuel rate | `fuelRateLPerHour`: loader catalog row `fuel_l_per_hour = 5`; bucket-as-power-unit falls back to `FALLBACK_BURN_L_PER_H.loader = 5`; `machineFuelBurnL(hours, 5, uplift)` | source-verified |
| Tank | loader: catalog `fuel_capacity_l = 70`; bucket: `loaderFuelStamp` gives `fuelCapacityL = fuelTankL = defaultFuelCapacityL('loader') = 70`; `FUEL_TANK_RESERVE_L = 5` | source-verified |
| Fuel draw | `fuelBurnAgainstReserve(tank, burn)`; `dry` → order pauses (`machine refuel — tank dry`); `lowReserve` → `FUEL_RESERVE_LOW` alert; `fuelTankL` persisted after burn | source-verified |
| Terrain fuel | `terrainFuelUplift` (+0.15 mud, +0.05 frozen, +0.10 forced) is applied to the burn in `workOrderFuelBurnL` and the wear pass | source-verified |
| Persistence | `engineHours`, `condition`, `resaleValueCents`, `mudWorkHours`, `fuelTankL` on the bucket's own `MachineState`; `applyMachineOdometer` runs every phase for the attachment and power unit | source-verified |
| Observation | `mudWorkHours` / `condition` / `grounded` in `buildObservation.infrastructure.machines`; `machine:mud` and `machine:condition_service` alerts | source-verified |

## Findings

- **SLB-H1** (High) — overload/tip/forced-misuse wear is not reachable.
- SLB-L5 (Low) — no cold-start refusal code; cold risk is a probability uplift.
