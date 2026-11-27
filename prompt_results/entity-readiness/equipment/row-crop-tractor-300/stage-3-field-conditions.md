# Stage 3 — Best and worst field conditions (trafficability, mud, frost, wear, fuel)

This stage covers whether dry vs muddy/frozen/untrafficable conditions change the 300-hp tractor's wear and fuel, whether grounding blocks impossible work, and whether the published formulas are live. Verdict: **fully functional at the mechanic level** (with the cold-breakdown wear-factor deviation noted as F10); all seven gates pass for the core wear/fuel/grounding loop.

## Evidence matrix

| Claim | Evidence | Source symbol | Class | Gate | Result |
|---|---|---|---|---|---|
| Mud water fraction ≥0.85 → wear ×2.5 | constants + `weatherWearMultiplier` | `engine/machinery.ts:75-118` | source-verified | Effective | Pass |
| Frozen <2 °C → wear ×1.6 | `FROZEN_WORK_TEMPERATURE_C`, branch | `engine/machinery.ts:77,101-114` | source-verified | Effective | Pass |
| Forced untrafficable → wear ×1.5 / fuel +10% | `trafficOverride` multiplies base | `engine/machinery.ts:88-91,115-117,137-139` | source-verified | Effective | Pass |
| Cold-season wearFactor 2 vs warm 0.5 | `freezing ? COLD_WEAR_MULTIPLIER : 0.5` in tick | `engine/machinery-system.ts:181,218` | source-verified | Executed | Pass |
| `wearPoints = min(5, hours × wearFactor × 0.1 × weatherMultiplier)` | exact formula | `engine/machinery.ts:179-183` | source-verified | Effective | Pass |
| `machineGrounded`/`GROUNDED_CONDITION` stops impossible work | condition <40 gate in activation, verdict and scheduler | `engine/machinery.ts:332,401-403`; `machine-capability.ts:81-92`; `registry-work-order-activation.ts:116-128`; `scheduler/index.ts:569-586` | source-verified | Reachable | Pass |
| Untrafficable field pauses unless override | `field.trafficable && !trafficOverrideFor(order)` | `engine/scheduler/index.ts:361-366,549-565,723-729` | source-verified | Executed | Pass |
| 26 L/h debited against 500 L tank | catalog rate + `machineFuelBurnL` + reserve draw | `catalog/data/equipment.json:69,83`; `engine/machinery.ts:971-995,912-932`; `engine/machinery-system.ts:192-203,379-398` | source-verified | Effective | Pass |
| Breakdown branch uses published warm factor | hardcoded `wearFactor: 2` | `engine/machinery-system.ts:218,232` | source-verified | Effective | **Fail — F10 (Low)** |

## Full trace

**Public tool/action and exact schema.** Field conditions are consumed by world tools (`plant_field`, `till_field`, `harvest_field`, `activate_work_order` with optional `trafficOverride`/`effectData.trafficOverride` in the closed schema — `input-schema-fallbacks.json#activate_work_order` includes `trafficOverride`-adjacent keys via effect data; `createWorkOrder` accepts `trafficOverride` at `engine/scheduler/work-orders.ts:111-215,453-455`). `get_machinery_status` discloses `mudWorkHours`, `weatherWearDeltaPct`, `grounded`, `freezing` (`tools/registry/machinery.ts:248,276-286`). `get_field_status`/`manage_work_windows` expose trafficability reasons (`lat.md/weather.md#Work windows`).

**Registration/availability predicate.** `workWindowToolEntries` and field-work tools register once; no tractor-specific predicate. The machinery tick is registered as the `machinery` system in the canonical order (`engine/tick.ts:26-43`), so conditions are applied on every phase tick.

**Handler and engine mutation.** `workWeatherContext` resolves field `soil.waterMm / fieldCapacityMm`, `soil.temperatureC` or weather-derived temperature, and `trafficabilityReason` (`engine/machinery-system.ts:97-140`). `createMachinerySystem` finds the order progressing on this tick, computes `weather`, `freezing`, `coldRisk`, `burnL`, then either rolls breakdown or applies `applyMachineWear(machine, {hours, wearFactor, weather})` and draws fuel with `fuelBurnAgainstReserve` (`:159-260`). Mud/frozen work stamps `mudWorkHours` and `weatherWearDeltaPct` (`engine/machinery.ts:189-196`).

**Scheduler/Night caller.** `runScheduler` pauses active orders on `!field.trafficable` unless `trafficOverrideFor(order)` (`engine/scheduler/index.ts:549-565`), and the queued-dispatch loop applies the same gate (`:723-729`). `workOrderFuelBurnL` shares the same burn math for cost posting (`engine/machinery-system.ts:432-455`; `engine/scheduler/index.ts:1211-1246`). The machinery tick runs after scheduler in canonical order, so wear/fuel see `lastProgressTicks` from this tick.

**Persisted state and invariants.** `MachineState.condition`, `engineHours`, `mudWorkHours`, `weatherWearDeltaPct`, `fuelTankL`, `outOfService`, `readyTick` are written. `withRecomputedResale` keeps resale in step with condition for wear (F02 applies only to cold exposure). Invariants bound non-negative machine fields and unique ids (`state/invariants.ts:896-903`).

**Observation/alert.** `applyFuelColdNotice` emits `FUEL_GELLING_RISK` for summer diesel on a freezing day (`engine/machinery-system.ts:867-916`); `applyFuelReserveNotices` emits `FUEL_RESERVE_LOW` pointing at refuel (`:923-952`); `observe-alerts.ts:921-945` surfaces cold-start/mud alerts. These notices lack `enablingTool` mappings (F07).

**Ledger/NAV settlement.** `fuelConsumptionPosting` and scheduler `postFuelAndWear` debit `fuel`/`repairs` and credit `inventory`/`equipment_reserve` (`engine/machinery.ts:770-794`; `engine/scheduler/index.ts:1211-1246`). Wear lowers condition → `withRecomputedResale` lowers `resaleValueCents` → NAV machinery bucket falls (`scoring.ts:461-462`). No caller-controlled weather or fuel price.

**Exact source symbols.** `engine/machinery.ts#weatherWearMultiplier#applyMachineWear#breakdownHazard#machineGrounded#machineFuelBurnL#fuelBurnAgainstReserve`; `engine/machinery-system.ts#createMachinerySystem#workWeatherContext#applyFuelReserveNotices`; `engine/scheduler/index.ts#runScheduler#trafficOverrideFor`; `engine/soil.ts#isTrafficable` (via `weather.md#Work windows`).

**Evidence class.** All source-verified; no runtime probe. Weather-seed effects are not runtime evidence.

## Stage verdict

**Fully functional (mechanics).** The described mud/frost/forced-work wear and 26 L/h burn formulas are live, consume persisted field/weather truth, gate work, and settle to ledger/NAV. One localized deviation: F10.
