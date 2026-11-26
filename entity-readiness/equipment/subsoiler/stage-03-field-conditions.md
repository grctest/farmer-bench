# Stage 3 — Best and worst field conditions

Verdict: **Fully functional (gating/observation), with a depth-of-relief limitation carried from stage 4.** Wet/frozen gates, weather wear multipliers and moisture/compaction disclosure are live and source-verified.

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
|---|---|---|
| Non-trafficable field pauses active order without override | `engine/scheduler/index.ts:549-562` (`!field.trafficable && !trafficOverrideFor(order)` → `pauseWorkOrder(..., 'weather', 'field not trafficable')`) | source-verified |
| Work-order creation accepts caller `trafficOverride`; forced work priced | `tools/registry-work-orders.ts#createOperationWorkOrder:191`; `machinery-system.ts#forcedWorkWeatherContext:1189-1201`; `machinery.ts#weatherWearMultiplier:95`, `#terrainFuelUplift:121` | source-verified |
| Mud ×2.5, frozen ×1.6, forced ×1.5 wear; mud/frozen/forced fuel uplift | `machinery.ts#MUD_WEAR_MULTIPLIER:79`, `#FROZEN_WEAR_MULTIPLIER:81`, `#FORCED_WORK_WEAR_MULTIPLIER:89`, `#weatherWearMultiplier:110-117`, `#terrainFuelUplift:136-139` | source-verified |
| Frozen defined by temp <2 °C; `soil.isTrafficable` has freeze + wet threshold | `machinery.ts#FROZEN_WORK_TEMPERATURE_C:77`; `engine/soil.ts#isTrafficable`; `lat.md/weather.md:40` (design intent) | source-verified |
| Agent sees moisture, trafficability, compaction and tillage system before committing | `engine/observe-views.ts#buildFieldObservation:1282-1299` (`trafficable`, `soilWaterMm`, `compaction`, `tillageSystem`); `lat.md/tools.md:19-24` | source-verified |
| `machineGrounded`/`GROUNDED_CONDITION=40` blocks <40 condition | `machinery.ts#machineGrounded:401`, `#GROUNDED_CONDITION:332`; `machine-capability.ts:81-91` | source-verified |

## Full trace

- **Public tool/action + schema.** `start_work_order` (`tools/registry/scheduler.ts:272`) with `trafficOverride`, `fieldId`, `implementWidthM`; `get_field_status`/`get_observation` expose field truth; schema keys in `input-schema-fallbacks.json` include `trafficOverride`, `fieldId`.
- **Registration/availability predicate.** `schedulerToolEntries` single registration; phase M/A/E; `providerVisibleTools` includes it.
- **Handler.** `createOperationWorkOrder` rejects `FIELD_IS_ENERGY_SITE` and `TILLAGE_SYSTEM_CONFLICT` (`registry-work-orders.ts:200-213`), records `trafficOverride` on the order (`:384`).
- **Engine mutation.** Scheduler pauses on non-trafficable ground; `createMachinerySystem` derives `MachineWeatherContext` via `workWeatherContext` (`machinery-system.ts:168-181`) and feeds `applyMachineWear(input.weather)`; `applyFieldOperationCompletion` till branch adds `+0.15` compaction on saturated ground (`crop-operations.ts:1099-1105`).
- **Scheduler/Night caller.** `runScheduler` (`scheduler/index.ts:369`); `resumeWeatherPausedOrders` reopens paused orders when conditions permit; `applyCalibrationConsequences` nightly notices.
- **Persisted state + invariants.** `field.trafficable`, `field.soil.waterMm/saturation/temperatureC`, `field.compaction`; `MachineState.mudWorkHours`, `weatherWearDeltaPct` (`machinery.ts:189-196`); invariants validate bounded soil/compaction.
- **Observation/alert.** `buildObservation`/`observe-alerts.ts:945` publishes mud-work-hour alert naming `get_field_status`; trafficability reason in field observation.
- **Ledger/NAV settlement.** No direct cash from conditions; weather wear raises `wearCents` in `postWorkOrderCosts` (`scheduler/index.ts#postWorkOrderCosts:1212-1254`) and forced work adds fuel uplift (`:1563-1576`).

## Gates (7)

| Gate | Status | Note |
|---|---|---|
| Exposed | Pass | Traffic override and observation tools exposed. |
| Reachable | Pass | Field/moisture state available to correct agent. |
| Executed | Pass | Pause/resume and multiplier math run in tick. |
| Effective | Pass | Wear/fuel/compaction change; wet pass smears. |
| Observable+recoverable | Pass | Field view + enabling notices; override is opt-in. |
| Settled+durable | Pass | Wear stamps persist; ledger holds. |
| Repeatable+economical | Partial | Depth-of-compaction reach never modeled (SUB-02/SUB-11). |

## Findings

SUB-02 (High) and SUB-11 (Medium) limit "compacted layer within reach of the shanks" to a single scalar; the gate itself is sound. See `findings-and-fixes.md`.
