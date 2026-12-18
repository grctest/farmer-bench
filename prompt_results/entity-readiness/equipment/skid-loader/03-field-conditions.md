# Stage 3 — Best and worst field conditions (trafficability, mud, frost, wear, fuel)

**Stage verdict: Fully functional**

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Result |
|---|---|---|---|
| Mud water fraction ≥ 0.85 → wear ×2.5 | `src/farmbench/engine/machinery.ts#MUD_WEAR_WATER_FRACTION = 0.85`, `#MUD_WEAR_MULTIPLIER = 2.5`, `#weatherWearMultiplier` (lines 158–202) | source-verified | Pass |
| Frozen ground < 2 °C → wear ×1.6 | `machinery.ts#FROZEN_WORK_TEMPERATURE_C = 2`, `#FROZEN_WEAR_MULTIPLIER = 1.6` (lines 161, 165) | source-verified | Pass |
| Forced untrafficable site → ×1.5 | `machinery.ts#FORCED_WORK_WEAR_MULTIPLIER = 1.5` (line 173) and `weatherWearMultiplier` line 200 | source-verified | Pass |
| `wearPoints = min(5, hours × wearFactor × 0.1 × weatherWearMultiplier)` (+ disclosed overload uplift) | `machinery.ts#applyMachineWear` (lines 265–295) | source-verified | Pass |
| Cold-season wearFactor 4 vs warm 0.5 | `machinery.ts#COLD_WEAR_MULTIPLIER = 4` (line 167); `src/farmbench/engine/machinery-system.ts` line 439 `(freezing ? COLD_WEAR_MULTIPLIER : 0.5)` | source-verified | Pass |
| `machineGrounded` / `GROUNDED_CONDITION = 40` stops impossible work | `machinery.ts#machineGrounded` (line 722), `#GROUNDED_CONDITION` (line 651), `#machineWorkRateFactor` (line 375); `machine-capability.ts` lines 185–196 | source-verified | Pass |
| Grounding reached mid-order pauses the order; frozen field pauses rather than wears harder | `machinery-system.ts` lines 275–304, 331–343, 588–599 | source-verified | Pass |
| 5 L/h burn debited against the loader's 70 L tank | catalog row `fuel_l_per_hour: 5`, `fuel_capacity_l: 70`; `machinery.ts#machineFuelBurnL` (line 1552), `#defaultFuelCapacityL` (loader → 70, line 1542); `machinery-system.ts` lines 377–420 | source-verified | Pass |
| Terrain fuel uplift for mud/frost (0.15 / 0.05, forced +0.1) | `machinery.ts#terrainFuelUplift` (lines 204–224) | source-verified | Pass |

## Complete loop trace

- **Exposed.** Weather/trafficability are not separate tools for the loader; they are engine inputs consumed by `createMachinerySystem` and published through `get_observation` (`src/farmbench/engine/observe.ts#infrastructure.machines` with `grounded`, `mudWorkHours`, `coldStartRiskPct`, `condition`, `enablingTool`, lines 3119–3131) and `get_machinery_status` (fuel/cold block). `manage_work_windows` exposes the trafficability verdict from `src/farmbench/engine/work-windows.ts#assessWorkWindow`.
- **Reachable.** Conditions derive from persisted field soil and seeded weather (`weatherForRunDay`, `soilTrafficabilityReason`), not caller values. The only caller-supplied lever is `trafficOverride`, which is disclosed and *increases* wear and fuel rather than bypassing them.
- **Executed.** `createMachinerySystem` resolves `workWeatherContext(next, seed, clock, fieldId, trafficOverride)` per operating order (lines 360–367), computes `wearFactor` from the freeze flag and constant (line 438–440), calls `applyMachineWear(machine, { hours, wearFactor, weather })`, and resolves the tank draw with `fuelBurnAgainstReserve` before wear. A grounded unit returns early; a dry tank pauses the order without accruing wear or hours (lines 410–420, 511–517).
- **Effective.** Condition falls by `wearPoints`, `resaleValueCents` is recomputed via `withRecomputedResale` on the stable basis, `engineHours` accumulates, `mudWorkHours` and `weatherWearDeltaPct` are stamped when the multiplier exceeds 1, and `fuelTankL` drops by the burn amount (bounded by the 5 L reserve).
- **Observable and recoverable.** Notices include `MACHINE_COLD_EXPOSURE`, `FUEL_RESERVE_LOW`, `TRAFFICABILITY`, `MACHINE_OUT_OF_SERVICE`; `enablingTool` points at `refuel`, `repair_machine`, `manage_work_windows`/`install_tile`. Refusals leave state unchanged.
- **Settled and durable.** Fuel cost settles through `postWorkOrderCosts` using `dieselQuoteCentsPerL`/`deliveredFuelPriceCentsPerL` (machinery.ts lines 1378–1455) into the `fuel`/`inventory` accounts; wear/cold-exposure value writes run through `withRecomputedResale`, which scoring reads. Invariants run post-invoke and at phase boundaries.
- **Repeatable and economical.** The same seeded day and field reproduce the same multiplier and burn; a second season starts from persisted condition/hours. Best case (dry, trafficable, within 70 L radius) imposes no multiplier; worst cases are bounded (2.5, 1.6, 1.5, and 4× cold wear factor with the 5-point wear cap). No runtime probe was performed.

**Bottom line:** Mud, frost, forced-site, grounding and fuel-burn mechanics match the prompt's constants and are live in the Night/fleet pass.
