# Stage 4 — Best and worst field conditions

Stage verdict: **Fully functional**. Evidence class: **source-verified**.

Weather/soil multipliers, cold-season wear, grounding bands and trafficability are all read from persisted field/weather state at the point of work and exposed before scheduling. Mud ×2.5, frozen ×1.6, forced ×1.5, cold wearFactor 2 vs season 0.5, and grounded <40 are live.

## Evidence matrix

| Claim | Class | Source symbol / file:line | Gate |
|---|---|---|---|
| Mud 2.5 / frozen 1.6 / forced ×1.5 wear multiplier | source-verified | `src/farmbench/engine/machinery.ts:74-117` (`MUD_WEAR_MULTIPLIER`, `FROZEN_WEAR_MULTIPLIER`, `FORCED_WORK_WEAR_MULTIPLIER`, `weatherWearMultiplier`) | Effective |
| Cold-season wearFactor 2 vs 0.5 in season | source-verified | `src/farmbench/engine/machinery-system.ts:181,218` (`isFreezingSeason`, `COLD_WEAR_MULTIPLIER`) | Executed |
| Condition bands 1 (≥70), 0.8–0.9 (40–69), grounded <40 | source-verified | `machinery.ts:214-221,400-403` | Effective |
| State-derived soil/weather context (not caller labels) | source-verified | `machinery-system.ts:97-140` (`workWeatherContext`) | Effective |
| Trafficability gate with priced override | source-verified | `scheduler/index.ts:550-564,723-728`; `machinery.ts:168-179` | Reachable |
| `isTrafficable`/`soilTrafficabilityReason` visible to agent | source-verified | `src/farmbench/engine/soil.ts:462,630`; `src/farmbench/tools/registry/observability.ts:253-269` | Observable |
| Mud/frozen fuel uplift and forced uplift priced | source-verified | `machinery.ts:120-140`; `scheduler/index.ts:1179-1209,1563-1578` | Effective |

## Full trace

- **Public tool / action + exact schema:** `get_field_status` (domain `observe`, phase `*`, generated paginated schema with `field_ids`, `include_zones`, `cursor`, `limit`); `start_work_order` with `trafficOverride`; `manage_work_windows` (`src/farmbench/tools/registry/work-windows.ts`).
- **Registration / availability predicate:** `observabilityToolEntries` `observability.ts:185`; all phase `*`; no availability predicate.
- **Handler:** `get_field_status.invoke` `observability.ts:191-303`; `workWindowGate` in `registry-work-orders.ts:214-235`.
- **Engine mutation:** none at observation; the roll pass mutates wear/fuel via `createMachinerySystem` `machinery-system.ts:159-260`.
- **Scheduler / Night caller:** `runScheduler` gates `!field.trafficable && !trafficOverride` (`scheduler/index.ts:550-564`), pauses with reason `field not trafficable`; forced override uses `forcedWorkWeatherContext` (`scheduler/index.ts:1179-1201`).
- **Persisted state + invariants:** `field.soil.waterMm/fieldCapacityMm/temperatureC`, `field.weatherWearDeltaPct`, `machine.mudWorkHours` (`machinery.ts:189-196`); invariants validate soil bounds (`invariants.ts:89`).
- **Observation / alert:** `trafficabilityReason` and `waterFilledPoreSpace` in `get_field_status` (`observability.ts:267-269`); work-window alerts via `buildObservation` (`src/farmbench/engine/work-windows.ts`).
- **Ledger / NAV settlement:** forced work posts extra fuel/wear through `postWorkOrderCosts` (`scheduler/index.ts:1212-1254`); no separate NAV effect.
- **Exact source symbols:** `weatherWearMultiplier` `machinery.ts:95`; `terrainFuelUplift` `machinery.ts:121`; `machineGrounded` `machinery.ts:401`; `workWeatherContext` `machinery-system.ts:97`; `isTrafficable` `soil.ts:630`; `soilTrafficabilityReason` `soil.ts:462`.

## Result

All gates pass for stage 4. The wet-ground roll penalty in `crop-operations.ts:1225` uses `soil.saturation > 0.85` while wear uses `waterFraction ≥ 0.85`; both are persisted truth and both bite, so no finding is raised.
