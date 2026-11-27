# Stage 3 — Best and worst field conditions (trafficability, mud, frost, wear, fuel)

**Stage verdict:** Functional at the helper/tick level. All prompt-stated constants are source-present and consumed by the machinery system. Evidence `source-verified`; runtime `not re-probed`. Note: the stage is source-wired even though stage 2 shows the construct order itself has no structural payoff.

## Evidence matrix

| Claim | Exact source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| Mud water fraction ≥0.85 → wear ×2.5 | `engine/machinery.ts#MUD_WEAR_WATER_FRACTION:75`, `#MUD_WEAR_MULTIPLIER:79`, `#weatherWearMultiplier:95-118` | source-verified | Effective | Pass |
| Frozen ground <2 °C → ×1.6 | `engine/machinery.ts#FROZEN_WORK_TEMPERATURE_C:77`, `#FROZEN_WEAR_MULTIPLIER:81`, `weatherWearMultiplier:101-114` | source-verified | Effective | Pass |
| Forced untrafficable site → ×1.5 | `engine/machinery.ts#FORCED_WORK_WEAR_MULTIPLIER:89`, `weatherWearMultiplier:115-117`; `engine/scheduler/work-orders.ts#WorkOrderEffectData.trafficOverride` | source-verified | Effective | Pass — multiplier composes on top of mud/frozen base |
| `wearPoints = min(5, hours × wearFactor × 0.1 × weatherWearMultiplier)` | `engine/machinery.ts#applyMachineWear:175-198` (`:181-183`) | source-verified | Executed | Pass |
| Cold-season `wearFactor` 2 vs warm 0.5 | `engine/machinery-system.ts:218` (`freezing ? COLD_WEAR_MULTIPLIER : 0.5`); `engine/machinery.ts#COLD_WEAR_MULTIPLIER:83` | source-verified | Executed | Pass |
| Fuel debit 5 L/h from 70 L tank; mud/frozen/forced uplifts | `catalog/data/equipment.json:420,434`; `engine/machinery.ts#machineFuelBurnL:971-995`, `#terrainFuelUplift:121-140`; `engine/machinery-system.ts#workOrderFuelBurnL:432-455`, `fuelRateLPerHour:379-398`, draw `:253-258` | source-verified | Executed / Effective | Pass |
| `machineGrounded` / `GROUNDED_CONDITION` stops impossible work | `engine/machinery.ts#GROUNDED_CONDITION:332`, `#machineGrounded:401-403`; `engine/scheduler/capacity.ts:65,91`; `engine/scheduler/machine-capability.ts:81-92` | source-verified | Reachable | Pass — grounded loader refused at capacity derivation and activation |
| 5 L tank reserve | `engine/machinery.ts#FUEL_TANK_RESERVE_L` (imported in machinery-system.ts / machinery-logistics.ts), `lowFuelReserveObservation:889+` | source-verified | Observable | Pass |

## Full end-to-end trace

- **Public tool / exact schema:** `get_field_status`/`get_observation` expose `trafficabilityReason` and weather (`tools/registry/field-work.ts`, `observe.ts`); `start_work_order` accepts `trafficOverride` (schema `#start_work_order`); `get_machinery_status` exposes `mudWorkHours`, `weatherWearDeltaPct`, `fuelTankL`, `usableFuelL`, `lowFuelReserve`, `freezing`, `coldStartRiskPct` (`tools/registry/machinery.ts:260-286`). Validation `runner/tool-validation.ts#validateToolArgs`; normalization `registry-types.ts#normalizeToolArgKeys`.
- **Registration / availability:** field/status tools registered once in `TOOL_REGISTRY` (`registry.ts:380-441`); machinery status `phase '*'` and available in all phases.
- **Handler / engine mutation:** no mutation in the read tools; weather context assembled by `engine/machinery-system.ts#workWeatherContext:...` (soil waterFraction `:123-129`, temperature `:112-122`, `trafficOverride` `:138`); wear written by `applyMachineWear:175-198` through `withRecomputedResale:286-298`; fuel written at `:253-258`.
- **Scheduler / Night caller:** `createMachinerySystem.run` (`machinery-system.ts:150-373`) runs each tick after scheduler progress; cold wear factor resolved at `:218`; `applyMachineWear` called at `:249`; scheduler also calls `weatherWearMultiplier` directly at `scheduler/index.ts:1578`.
- **Persisted state + invariants:** `machine.condition`, `engineHours`, `mudWorkHours`, `weatherWearDeltaPct`, `fuelTankL`, `resaleValueCents`; invariants enforce non-negative safe-integer money and 0..100 condition (`invariants.ts:896-906`), `assertConditions` in `invariants-extra.ts`.
- **Observation / alert:** `machine:mud` alert with `get_field_status` enabling tool (`observe-alerts.ts:940-948`); `FUEL_RESERVE_LOW` enabling `refuel` (`machinery.ts#lowFuelReserveObservation`, machinery-system.ts:923-952).
- **Ledger / NAV settlement:** fuel cost posted by `postWorkOrderCosts` (`scheduler/index.ts:1579-1585`); condition write recomputes resale in the same mutation (`withRecomputedResale`), so NAV follows persisted truth.
- **Callers / rollback / duplicates / units:** `weatherWearMultiplier` has live callers in machinery-system.ts:180/232/249 and scheduler/index.ts:1578; `terrainFuelUplift` live at machinery-system.ts:196,448; all pure helpers return neutral when context absent (`:98`, `:124`). No caller-controlled weather values reach settlement — context is derived from soil/weather state.

## Finding references

- No stage-specific finding. Cross-cutting `SL-001` means the wear/fuel cost of a construct order is real while its structural benefit is not.
