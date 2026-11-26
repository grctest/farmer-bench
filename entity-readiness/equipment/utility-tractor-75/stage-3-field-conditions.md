# Stage 3 — Best and worst field conditions (trafficability, mud, frost, wear, fuel)

**Stage verdict:** Functional. The exact wear/fuel/grounding formulas are live in the machinery tick and consume persisted soil/weather state. Evidence `source-verified`; runtime `not re-probed`.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| Mud ≥0.85 water → ×2.5, frozen <2 °C → ×1.6, forced untrafficable → ×1.5 | `engine/machinery.ts:74-91` constants; `#weatherWearMultiplier:95-118` | `source-verified` | Effective | Pass — `MUD_WEAR_WATER_FRACTION 0.85`, `FROZEN_WORK_TEMPERATURE_C 2`, `MUD_WEAR_MULTIPLIER 2.5`, `FROZEN_WEAR_MULTIPLIER 1.6`, `FORCED_WORK_WEAR_MULTIPLIER 1.5`; rounding 4 dp |
| `wearPoints = min(5, hours × wearFactor × 0.1 × weatherMultiplier)` | `engine/machinery.ts#applyMachineWear:175-198` (`:181-182`) | `source-verified` | Effective | Pass |
| Cold-season wearFactor 2 vs warm 0.5 | `engine/machinery-system.ts:218` (`freezing ? COLD_WEAR_MULTIPLIER : 0.5`); `COLD_WEAR_MULTIPLIER = 2` at `engine/machinery.ts:83` | `source-verified` | Effective | Pass. (Breakdown branch hardcodes `2` at `:232` — `UT75-012`, Low.) |
| Grounding stops impossible work | `engine/machinery.ts#machineGrounded:401-403`, `GROUNDED_CONDITION 40` (`:332`); `engine/scheduler/machine-capability.ts:81-92`; `tools/registry-work-order-activation.ts:116-128` | `source-verified` | Reachable / Executed | Pass — grounded machine refused at activation and auto-dispatch |
| `machineFuelBurnL` debits 7 L/h from 70 L tank | `engine/machinery.ts#machineFuelBurnL:971-995`; catalog `fuel_l_per_hour 7`, `fuel_capacity_l 70`; `engine/machinery-system.ts#fuelRateLPerHour:379-398`, `#fuelBurnAgainstReserve:912-932` (machinery.ts) | `source-verified` | Effective | Pass — rate from catalog by `equipmentId` (`:383-391`), 5 L reserve floor (`:819`), dry order paused (`:276-288`) |
| Trafficability context from persisted soil/weather | `engine/machinery-system.ts#workWeatherContext:97-140` (soil `waterMm/fieldCapacityMm`, `temperatureC`, `soilTrafficabilityReason`); `engine/soil.ts#soilTrafficabilityReason` | `source-verified` | Effective | Pass |
| Forced-work notice / priced mud | `engine/machinery-system.ts:168-179` (`trafficOverride` from order `effectData`), `engine/scheduler/work-orders.ts#WorkOrderEffectData` (`trafficOverride`) | `source-verified` | Observable | Pass |

## Full end-to-end trace

- **Public tool / exact schema:** no direct "work field" tool in this stage; conditions are consumed via work-order creation/activation (`activate_work_order`, field-work tools) and observed through `get_field_status`/`get_observation`; `configure_machine` can set `ballastKg`/`tyrePressureKpa` (bounded by `MACHINE_PHYSICS_BOUNDS`, `machinery-configure.ts:280-313`).
- **Registration / availability:** machinery tick system registered via `engine/systems.ts#createStandardSystems` (canonical order `engine/tick.ts#CANONICAL_SYSTEM_ORDER`); no separate tool registration.
- **Handler (tick):** `engine/machinery-system.ts#createMachinerySystem:144-376`, `run` at `:150-374`.
- **Engine mutation:** `applyMachineWear` (`:249`), `applyMachineWear(..., wearFactor:2)` on breakdown (`:232`), fuel draw (`:253-258`), `coldStartRiskPct` (`:250-252`), `mudWorkHours`/`weatherWearDeltaPct` (machinery.ts `:189-196`), order pause (`:262-290`).
- **Scheduler / Night caller:** `createMachinerySystem` runs each tick; wear/fuel only when `order.lastProgressTick === clock.ticks` (`:160-167`) — Night-only steps at `:301-314`.
- **Persisted state + invariants:** machine `condition`, `resaleValueCents` (via `withRecomputedResale`), `engineHours`, `fuelTankL`, `coldStartRiskPct`; work order status/pausedReason; invariants `assertConditions` (`invariants-extra.ts:644-669`), money bounds (`invariants.ts:896-902`).
- **Observation / alert:** `get_machinery_status` exposes `mudWorkHours`, `weatherWearDeltaPct`, `lowFuelReserve`, `freezing`, `freezingBasis`, `coldStartRiskPct` (`tools/registry/machinery.ts:276-287`); `FUEL_GELLING_RISK` notice (`machinery-system.ts:867-917`); `MACHINE_COLD_EXPOSURE` notice (`:1124-1135`); `machine:mud` alert (`observe-alerts.ts:940-945`).
- **Ledger / NAV settlement:** work-order fuel cost posted by scheduler (`engine/scheduler/index.ts` posts fuel/wear ledger costs) using `fuelConsumptionPosting` (`engine/machinery.ts:770-794`); condition change flows to `resaleValueCents` → NAV machinery bucket (`engine/scoring.ts:461-462`).
- **Callers / rollback / duplicates / units:** `weatherWearMultiplier`/`terrainFuelUplift` are pure and rounded; negative hours rejected (`machinery.ts:179,977`); no caller-supplied wear multiplier or fuel price reaches these helpers; single tick caller.

## Finding references

- `UT75-012` — breakdown wear path hardcodes `wearFactor: 2` rather than the computed cold/warm factor (Low).
- `UT75-008`/`UT75-002` — `FUEL_GELLING_RISK` and cold-start readouts lack named enabling tools / are inverted (stage 11).
