# 3. Best and worst field conditions (trafficability, mud, frost, wear, fuel)

## Scope

Best: dry, trafficable field, low wind, current calibration. Worst: mud water fraction ≥ 0.85 (wear ×2.5), frozen ground < 2 °C (×1.6), forced untrafficable (×1.5), high wind drift. Confirm `applyMachineWear` maths, cold `wearFactor` 4 vs warm 0.5, `machineGrounded`/`GROUNDED_CONDITION`, and `machineFuelBurnL` at 12 L/h against the 400 L tank.

## Evidence matrix

| Trace element | Value (source-verified on 2026-12-29) |
|---|---|
| Wear formula | `src/farmbench/engine/machinery.ts#applyMachineWear`: `baseWear = hours × wearFactor × 0.1`; `wearPoints = Math.min(5, baseWear × weatherWearMultiplier(weather) × (1 + overloadWearUplift))`; `condition = max(0, condition − wearPoints)` |
| Weather multipliers | `#weatherWearMultiplier`: mud (`waterFraction ≥ 0.85`, `MUD_WEAR_WATER_FRACTION`) ×2.5; frozen (`temperatureC < 2`, `FROZEN_WORK_TEMPERATURE_C`) ×1.6; `trafficOverride` ×1.5; frozen/mud mutually exclusive; rounded to 4 dp |
| Weather context | `workWeatherContext` (`machinery-system.ts`) resolves `waterFraction` (soil `waterMm / fieldCapacityMm`) and `temperatureC` (soil temp, else weather mean); `trafficabilityReason` from `soilTrafficabilityReason(soil)` |
| Cold/warm wear factor | `machinery-system.ts` line ~471: `wearFactor = (freezing ? COLD_WEAR_MULTIPLIER : 0.5) × (1 + fuelQualityUpliftPct) × (1 + foulingUplift)`; `COLD_WEAR_MULTIPLIER = 4` |
| Grounded gate | `#machineGrounded` = `condition < GROUNDED_CONDITION` (40); `machineWorkRateFactor` returns 0 below 40; `machineCapabilityVerdict` refuses bound work with `MACHINE_OUT_OF_SERVICE` (`grounded_until_serviced`) and the Night wear pass pauses an order mid-pass |
| Frozen ground pause | `createMachinerySystem` pauses active orders on a field that turns frozen (`FROZEN_GROUND` notice) unless `trafficOverride` is set; forced work pays the ×1.5 wear and +10% fuel uplift |
| Fuel burn | `#machineFuelBurnL(hours, rateLPerHour, calibrationUplift, terrainUplift, qualityUplift)`; `fuelRateLPerHour` uses catalog `fuel_l_per_hour` = 12 for `sprayer_self_propelled`; tank capacity `400` (`fuelCapacityL`) |
| Fuel draw/outage | `#fuelBurnAgainstReserve` keeps `FUEL_TANK_RESERVE_L` (5 L) floor; a dry burn stops the machine and pauses the order (`dry` set → `pauseWorkOrder('machine refuel — tank dry')`); `machineCapabilityVerdict` refuses `FUEL_EMPTY` with `enablingTool: 'refuel'` |
| Drift/wind | `sprayDecisionWeather` (from `crop-operations.ts`) supplies wind; `driftSetbackDistanceM` widens the buffer; `driftDepositionFactor` pays 0 downwind; `sprayDriftDecision`/`DRIFT_RISK_TOLERANCE` (0.35) in `application-constraints.ts`; `checkApplicationLabel` returns `WIND_SPEED`/`DRIFT_OFF_TARGET` |
| Observation | `get_field_status` / `get_machinery_status` publish `mudWorkHours`, `weatherWearDeltaPct`, `fuelTankL`, `usableFuelL`, `lowFuelReserve`, `grounded`, `freezing`, cold-start risk |
| Invariants | `invariants-extra.ts` validates machine maintenance fields and conditions |

## Gate verdicts

- **Exposed**: yes (weather/trafficability derive from existing state; no caller input).
- **Reachable**: yes.
- **Executed**: yes — Night wear pass and dispatch gates read the same `MachineWeatherContext`.
- **Effective**: yes — mud/frost/override change persisted condition, fuel draw and order status.
- **Observable/recoverable**: yes — `MACHINE_GROUNDED`, `FROZEN_GROUND`, `FUEL_EMPTY`, `lowFuelReserve` disclosures and enabling tools.
- **Settled/durable**: yes — condition/fuel/odometer persisted under `machinery.machines`.
- **Repeatable/economical**: static only.

## Stage verdict

**Fully functional (static)**.

## Findings

None specific to this stage beyond SP-04 (`working_speed_kph` null) listed in [findings-and-fixes.md](findings-and-fixes.md).

