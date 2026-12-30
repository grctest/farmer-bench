# Stage 3 — Best and worst field conditions

## Status

**Partially functional.** The wear multipliers, grounding and distance-fuel
mechanic exist and are per-truck, but the road-haul distance used for fuel is
the field-geometry plan distance rather than the route distance (SGT-F-03).

## Evidence matrix

| Requirement | Public tool / action | Registration / availability predicate | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV settlement | Source symbol (evidence class) |
|---|---|---|---|---|---|---|---|---|---|
| Mud (waterFraction ≥ 0.85) wear ×2.5 | runs inside work-order progress (read-only context; `trafficOverride` arg on field work / `start_work_order`) | `weatherWearMultiplier` returns `2.5` when `waterFraction >= 0.85` | `applyMachineWear` | condition falls by `min(5, hours×wearFactor×0.1×multiplier)`; `mudWorkHours` / `weatherWearDeltaPct` persisted; resale recomputed via `withRecomputedResale` | `createMachinerySystem` Night wear pass | `MachineState.condition`, `mudWorkHours`, `weatherWearDeltaPct`, `resaleValueCents`; invariants check non-negative finite | `get_machinery_status` returns `mudWorkHours` / `weatherWearDeltaPct` | NAV reads reduced `resaleValueCents` | `engine/machinery.ts#weatherWearMultiplier`, `#applyMachineWear` (source-verified) |
| Frozen ground (< 2 °C) ×1.6; forced ×1.5 | same | `frozen = context.freezing || temperatureC < 2`; `base = 1.6`; ×1.5 when `trafficOverride` | same | same formula | same | same | same | same | `engine/machinery.ts#weatherWearMultiplier` (source-verified) |
| Cold-season `wearFactor` 4 vs warm 0.5 | same | `freezing ? COLD_WEAR_MULTIPLIER(4) : 0.5`, multiplied by fuel-quality and fouling uplifts | `applyMachineWear` | `wearPoints = min(5, hours × wearFactor × 0.1 × weatherMultiplier × (1 + overload))` | `createMachinerySystem` Night pass | same | `appliedWearMultiplier` set when freezing | same | `engine/machinery.ts#COLD_WEAR_MULTIPLIER`, `engine/machinery-system.ts#createMachinerySystem` (source-verified) |
| `machineGrounded` / `GROUNDED_CONDITION` stops travel | any `haul` order; `activate_work_order`; dispatch | `machineGrounded` is `condition < 40`; `machineCapabilityVerdict` returns `MACHINE_OUT_OF_SERVICE` (reason `grounded_until_serviced`); `machineWorkRateFactor` 0 below 40 | activation / scheduler | order paused (`paused_operator` via `grounded` set) with `MACHINE_GROUNDED` notice; no further progress | `runScheduler` + Night wear pass | `workOrders[].status = paused_operator`; machine condition persists | `MACHINE_GROUNDED` notice, names `repair_machine` | no ledger | `engine/machinery.ts#machineGrounded`, `#GROUNDED_CONDITION`, `#machineWorkRateFactor` (source-verified) |
| Distance fuel 0.35 L/km × two trucks | any `haul`/`transport_machine` order | `roadHaulBurnL` reads catalog `fuel_l_per_km` (0.35); `loads = truckLoadsForBushels(bushels)`; `burn = distance × 0.35 × loads × (1 + terrainUplift)` | machinery tick | `fuelBurnAgainstReserve` debits `fuelTankL`, never below `FUEL_TANK_RESERVE_L` (5 L); dry tank pauses order | `createMachinerySystem` | `machine.fuelTankL`; `machine.fuelTankL <= fuelCapacityL` invariant; `dry` set; `NOTICE` reserved | `FUEL_RESERVE_LOW` alert (`refuel`); dry-tank pause record | fuel is a tank inventory draw (not a cash line at burn; refuel purchase posts cash) | `engine/machinery-system.ts#roadHaulBurnL`, `engine/machinery.ts#machineFuelBurnL`, `#FUEL_TANK_RESERVE_L` (source-verified) |
| Route distance used for haul fuel | `haul_load` | `roadHaulBurnL` uses `chargedRoadKm(order)` when an order exists — that value is `totalDistanceKm` from the field-geometry plan (`planOperation`) | `haul_load` / scheduler | **defect**: a 200 × 809 m field at 6 m width gives ≈28.2 km, not the 18 km elevator route; a 2-load 1,000 bu haul burns ~19.7 L instead of 12.6 L | `createMachinerySystem` | fuel tank / wear | no alert | higher fuel cost than intended | `engine/machinery-system.ts#roadHaulBurnL`, `engine/physics.ts#planOperation` (source-verified) — see SGT-F-03 |

## Derived arithmetic

- Warm field work on a truck: wear = `hours × 0.5 × 0.1` = 0.05 condition/h
  (one 10 h tick = 0.5 points, capped at 5).
- Freezing field work: `4 × 0.1 = 0.4` condition/h, plus mud 2.5 → 1.0
  condition/h (cap 5/tick).
- Forced traffic (+1.5) and frozen (1.6) can stack multiplicatively.
- A 500 bu elevator haul should burn `18 × 0.35 = 6.3 L` (one load); because of
  SGT-F-03 the live order burn is derived from the field plan distance.

## Findings

- **SGT-F-03 (High):** road-haul fuel uses the field-geometry distance instead
  of the destination distance (`roadHaulBurnL` → `chargedRoadKm(order)`).

## Assessment

Wear multipliers, cold wear factor, grounding and reserve tank mechanics are
implemented per truck and source-consistent. Distance fuel is wired but its
distance basis is wrong for the realised haul path; two trucks in parallel do
double the fuel line, as required.
