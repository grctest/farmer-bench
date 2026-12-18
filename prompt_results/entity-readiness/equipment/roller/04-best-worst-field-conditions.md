# Stage 4 — Best and worst field conditions

**Stage verdict: Fully functional**
**Evidence class: source-verified** (static). No runtime probe was performed; no dispatcher success is claimed.

## Scenario / provenance
Seed / ruleset / opening scenario / horizon: **none used** (source-only). Weather/soil inputs are read from persisted state by `machinery-system`'s nightly/pass-time seam, never from caller labels.

## Requirement
`weatherWearMultiplier` ×2.5 mud / ×1.6 frozen / ×1.5 forced; cold-season wearFactor 4 vs 0.5 in season; `machineGrounded`/`machineWorkRateFactor` read persisted condition; `isTrafficable`/`soilTrafficabilityReason` visible before scheduling.

## Evidence matrix

| Gate | Verdict | Source symbol | Evidence |
|---|---|---|---|
| Mud ×2.5 | Pass | `machinery.ts#weatherWearMultiplier` (179-201), `MUD_WEAR_MULTIPLIER=2.5` (163) | `waterFraction >= 0.85` (MUD_WEAR_WATER_FRACTION=0.85) selects 2.5. |
| Frozen ×1.6 | Pass | `weatherWearMultiplier`, `FROZEN_WEAR_MULTIPLIER=1.6` (165) | `freezing === true` or `temperatureC < 2` selects 1.6. |
| Forced ×1.5 | Pass | `weatherWearMultiplier` line 199-200, `FORCED_WORK_WEAR_MULTIPLIER=1.5` (173) | `trafficOverride === true` multiplies base by 1.5. |
| Cold wear 4 vs 0.5 | Pass | `machinery-system.ts:438-440`, `machinery.ts#COLD_WEAR_MULTIPLIER=4` (167) | `wearFactor = (freezing ? 4 : 0.5) × (1 + fuelQualityUpliftPct)`. |
| Persisted condition → grounded/rate | Pass | `machinery.ts#machineGrounded` (722-724), `#machineWorkRateFactor` (375-382), `GROUNDED_CONDITION=40` | `grounded = condition < 40`; rate 1 at ≥70, 0.8–0.9 at 40–69, 0 below 40. Read from machine state. |
| Trafficability visible | Pass | `soil.ts#isTrafficable`, `#soilTrafficabilityReason` (466-476), `observe-views.ts:3536,2398`, `get_field_status` | Reasons `frozen`/`saturated`/`trafficable` exposed via `trafficabilityByFieldId` and `trafficabilityReason`, plus `get_machinery_status` setup hints. |
| Weather context from persisted truth | Pass | `machinery-system.ts:180-201` `machineWeatherContext` | `waterFraction = soil.waterMm / soil.fieldCapacityMm`; `temperatureC` from `weatherForRunDay`; `trafficabilityReason` from soil; `trafficOverride` from order stamp. |
| Live caller | Pass | `machinery-system.ts#applyMachineWear` calls at 497/518 with `{hours, wearFactor, weather}`; `applyMachineWear` (machinery.ts:265-295) | wear = `min(5, hours × wearFactor × 0.1 × weatherMultiplier × (1+overload))`, persists via `withRecomputedResale` and stamps `mudWorkHours`/`weatherWearDeltaPct`. |

## Complete trace
- **Public tool/action + schema:** read tools `get_field_status`, `get_weather_forecast`, `get_machinery_status`; no caller-supplied weather/condition scalar is admitted to wear math.
- **Registration / availability predicate:** read tools phase `*`; machinery-system tick system registered as `machinery` in `CANONICAL_SYSTEM_ORDER` (`tick.ts:26-43`).
- **Handler:** `createMachinerySystem` per-phase pass resolves weather/soil for each active order, computes `wearFactor`, `terrainUplift`, rolls breakdown, draws fuel, then applies wear.
- **Engine mutation:** `applyMachineWear` recomputes condition, resale and engine hours; `mudWorkHours`/`appliedWearMultiplier` stamps; frozen orders paused (`frozen_ground` notice).
- **Scheduler/Night caller:** `runTick` → machinery system on every phase; Night additionally runs maintenance/lay-up/cold exposure.
- **Persisted state / invariants:** `machine.condition`, `engineHours`, `resaleValueCents`, `mudWorkHours`, `weatherWearDeltaPct`; `field.soil.waterMm/fieldCapacityMm`; invariants checked at effect/tick boundaries.
- **Observation / alert:** `observe-alerts.ts:1687-1710` mud-work alert and condition-service alert with `enablingTool: get_field_status` / `repair_machine`; notices `FROZEN_GROUND`, `MACHINE_GROUNDED`.
- **Ledger / NAV settlement:** accelerated wear lowers `resaleValueCents` through `withRecomputedResale`, which scoring counts (`scoring.ts:780-783`).
- **Exact source symbols:** `engine/machinery.ts#weatherWearMultiplier`, `#terrainFuelUplift`, `#applyMachineWear`, `#machineWorkRateFactor`, `#machineGrounded`, `#COLD_WEAR_MULTIPLIER`, `#GROUNDED_CONDITION`; `engine/machinery-system.ts#createMachinerySystem`, weather context helper; `engine/soil.ts#isTrafficable`, `#soilTrafficabilityReason`.

## Resolved since prior audit
No open prior finding maps here. Mud/frost/forced multipliers and cold wear were source-wired in the historical report and remain so.

## Findings
None at this stage.

Back to the [pack index](README.md).
