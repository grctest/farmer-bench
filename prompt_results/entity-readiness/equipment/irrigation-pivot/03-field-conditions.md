# 03 — Best and worst field conditions

## Scope

Best: a field below field capacity with an ET deficit worth closing. Worst: a saturated/waterlogged field (more water wastes fuel, risks runoff) or frozen conditions (burst pipes, frozen ground). Verify the wear formula, cold vs warm `wearFactor`, `machineGrounded`/`GROUNDED_CONDITION`, and pump fuel burn through `machineFuelBurnL`.

## Evidence matrix

| Trace element | Exact source | Evidence |
|---|---|---|
| Wear formula | `src/farmbench/engine/machinery.ts#applyMachineWear`: `wearPoints = min(5, hours * wearFactor * 0.1 * weatherWearMultiplier(input.weather) * (1 + overloadWearUplift))`; condition floored at 0; engine hours accumulate; `withRecomputedResale` recomputes NAV | source-verified |
| Weather multiplier | `src/farmbench/engine/machinery.ts#weatherWearMultiplier`: mud `waterFraction >= 0.85` → ×2.5, frozen `< 2 °C` → ×1.6, forced `trafficOverride` → ×1.5; returns 1 with no context | source-verified |
| Cold vs warm wear factor | `src/farmbench/engine/machinery-system.ts` (wear loop): `wearFactor = (freezing ? COLD_WEAR_MULTIPLIER : 0.5) * (1 + fuelQualityUpliftPct) * (1 + foulingUplift)` where `COLD_WEAR_MULTIPLIER = 4` | source-verified |
| Grounding | `src/farmbench/engine/machinery.ts#GROUNDED_CONDITION = 40`, `machineGrounded(machine) = condition < 40`; `machineWorkRateFactor` returns 0 below 40; the machinery loop pauses the order with `grounded` when a machine crosses 40 mid-order | source-verified |
| Saturation gate | `src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility`: `soil.waterMm >= fieldCapacityMm` → `SOIL_SATURATED`; below wilting point with no stand → `BELOW_WILTING_POINT` (both before permit/well accounting, non-destructive) | source-verified |
| Trafficability | `src/farmbench/engine/soil.ts#isTrafficable` (frozen below 2 °C / ~95% field capacity); `createMachinerySystem` pauses an active field order on frozen ground with `frozen_ground` unless `trafficOverride` | source-verified |
| Fuel burn | `src/farmbench/engine/machinery.ts#machineFuelBurnL(hours, rate, calibrationUplift, terrainUplift, qualityUplift)`; `terrainFuelUplift` adds 0.15 mud / 0.05 frozen / 0.10 forced; per-machine rate from catalog `fuel_l_per_hour` (12 for the pivot) | source-verified |
| Fuel draw / reserve | `src/farmbench/engine/machinery.ts#fuelBurnAgainstReserve` keeps a 5 L floor; `fuelTankL` stamped at purchase (catalog `fuel_capacity_l: 100` → `catalogFuelStamp`), so the pivot *is* in the fuel regime | source-verified |
| Dry tank gate | machinery loop: `fuelDraw.dry` pauses the order on the tick that empties usable fuel; no wear/engine hours accrue on that tick | source-verified |
| Pump energy | `src/farmbench/engine/water-rights.ts#irrigationEnergyKwh` (well `pumpEfficiency`, `energyKwhPerMl`), `irrigationEnergyCostCents` posts `utilities`/`cash` at completion | source-verified |
| Cold/freeze burst | `src/farmbench/engine/water-rights.ts#winterisationStatus` / `burstPipeOutcome` / `applyBurstToField`; Night writer `src/farmbench/engine/agronomy-field-weather.ts` + `agronomy.ts` (`burstCostPosted: true`) | source-verified |
| Observation | `FieldWaterServiceObservation.waterBudget` (soil water, field capacity, ET deficit), `nextRejectionCode`; `get_machinery_status` exposes `fuelTankL`, `usableL`, cold/flags | source-verified |

## Gate results

| Gate | Result |
|---|---|
| Exposed | Pass — the gates are live in `checkIrrigationFeasibility` and the machinery loop |
| Reachable | Pass — saturation and freezing are physically reachable from persisted field/weather state |
| Executed | Pass — `SOIL_SATURATED` rejects before any state write; frozen-ground pause is posted by the machinery system |
| Effective | Pass — best-case irrigation closes the ET deficit up to field capacity; worst-case (saturated) is refused and (over-application) records `wastedWaterMm` in `IrrigationEventState`; runoff risk is carried by `fieldWaterSetbackCheck` warnings in `assertIrrigationOrderGates` |
| Observable / recoverable | Pass — rejection data names `fieldId`, `waterMm`, `fieldCapacityMm`; the next actionable step is to wait for drainage/ET; frozen-ground pause auto-resumes via the scheduler |
| Settled / durable | Pass — `waterMm`, saturation and `IrrigationEventState` persist; burst stamps persist through the year |
| Repeatable | Pass — condition wears per pass; wear formula bounded at 5 points per tick |

## Notes

- The prompt's phrase "a saturated or waterlogged field where more water wastes fuel" is only partly represented: a saturated field is **refused** (`SOIL_SATURATED`), not accepted as wasteful. Over-application on a non-saturated field is accepted and recorded as `wastedWaterMm`.
- `terrainFuelUplift`/`weatherWearMultiplier` take a `MachineWeatherContext` built by `workWeatherContext` (`machinery-system.ts`) from the field soil water fraction and field temperature.

## Stage outcome

**Fully functional (technical)** — best/worst condition behaviours are real, bounded and persisted.

**Evidence class:** source-verified. **Runtime:** not probed.
