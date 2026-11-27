# Stage 4 — Best and worst field conditions

Verdict: **Fully functional** for the wear/rate physics and trafficability gating. The dry-cut-window helper is advisory-only (folded into FC-03); all weather/condition multipliers that price a mowing pass have live callers.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `get_field_status`, `manage_work_windows`, `get_observation`, `get_machinery_status` registered |
| Reachable | Pass | Trafficability and work-window reads have no hidden prerequisite |
| Executed | Pass | `createMachinerySystem.run` computes weather context per active order and applies wear/fuel |
| Effective | Pass | Mud ×2.5, frozen ×1.6, forced ×1.5; wearFactor 2 in freeze vs 0.5 in season; rate/grounding from persisted condition |
| Observable + recoverable | Pass | `isTrafficable`, `soilTrafficabilityReason`, work-window alerts, `mudWorkHours`, `weatherWearDeltaPct`, `grounded` |
| Settled + durable | Pass | Wear persists condition and recomputes resale through `withRecomputedResale` |
| Repeatable + economical | Pass | Helpers are pure and deterministic from persisted weather/soil |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Mud ×2.5, frozen ×1.6, forced ×1.5 | `machinery.ts:74-117` (`weatherWearMultiplier`) | thresholds 0.85 water fraction, <2 °C; forced multiplies by `FORCED_WORK_WEAR_MULTIPLIER=1.5` | source-verified |
| Cold-season wearFactor 2 vs 0.5 | `machinery.ts:83` (`COLD_WEAR_MULTIPLIER`), `machinery-system.ts:218` | `wearFactor = freezing ? 2 : 0.5`; breakdown branch uses 2 | source-verified |
| Live caller on a tick | `machinery-system.ts:159-260` | active order with `lastProgressHours>0` drives `applyMachineWear(machine,{hours,wearFactor,weather})` | source-verified |
| Rate factor 1 / 0.8–0.9 / grounded <40 | `machinery.ts:214-221,401-403` | ≥70→1; 40–69→0.8..0.897; <40 grounded; scheduler uses factor at `scheduler/index.ts:600` | source-verified |
| Persisted condition drives both | `scheduler/index.ts:600`, `machine-capability.ts:81-92` | condition read from `state.machinery.machines`, no caller-supplied override | source-verified |
| Weather context reaches wear helpers | `machinery-system.ts:97-140` (`workWeatherContext`) | soil water/temperature/trafficability reason + weather fallback | source-verified |
| Trafficability gate | `scheduler/index.ts:550-565,723-729`, `weather.md#Work windows` design | untrafficable field pauses unless `trafficOverride`, which prices mud wear/fuel | source-verified |
| Observation of conditions | `observe.ts:310-319`, `observe-alerts.ts:921-945`, `observe-views.ts` | work-window statuses, `mudWorkHours`, cold-start, trafficability in field status | source-verified |
| Dry cutting-window advisory | `forage.ts:583-595` (`forageCutWindow`) | no live caller; not published in observation | source-verified |

## Full trace

1. **Public tool/action + schema.** `get_observation`, `get_field_status`, `manage_work_windows`, `get_forecast`, `get_machinery_status` (phase `*` reads); no write tool in this stage.
2. **Registration/availability.** Read tools in `TOOL_REGISTRY`; machinery status from `machineryToolEntries` order 43.
3. **Handler.** `workWeatherContext` (`machinery-system.ts:97-140`) assembles `MachineWeatherContext` from `field.soil` and `weatherForRunDay`; `isFreezingSeason` (`machinery.ts:939-944`) uses temperature first, calendar band second.
4. **Engine mutation.** `applyMachineWear` (`machinery.ts:175-198`) computes `min(5, hours×wearFactor×0.1×weatherMultiplier)`; `weatherWearDeltaPct` and `mudWorkHours` persisted when multiplier >1.
5. **Scheduler/Night caller.** `createMachinerySystem.run` (`:150-309`) runs every tick for active orders; Night adds calibration, cold exposure and lay-up passes.
6. **Persisted state + invariants.** `MachineState.condition`, `engineHours`, `mudWorkHours`, `weatherWearDeltaPct`; resale recomputed in the same write via `withRecomputedResale` (`machinery.ts:286-298`).
7. **Observation/alert.** `FUEL_RESERVE_LOW`, `FUEL_GELLING_RISK`, `MACHINE_COLD_EXPOSURE`, mud and work-window alerts (`machinery-system.ts:867-951`, `observe-alerts.ts:921-945`).
8. **Ledger/NAV settlement.** Mud/frozen fuel uplift via `terrainFuelUplift` (`machinery.ts:121-140`) and `fuelBurnAgainstReserve` (`:912-932`); condition loss flows to NAV (`scoring.ts:461-464`).
9. **Evidence class.** Source-verified arithmetic and call graph; no runtime probe.

## Findings

- No Critical/High finding in this stage. The unused `forageCutWindow` helper is recorded under FC-03 because it is an observation-layer omission of the cutting-window decision, not a wear/rate defect.
