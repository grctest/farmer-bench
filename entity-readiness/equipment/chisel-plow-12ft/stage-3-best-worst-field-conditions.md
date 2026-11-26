# Stage 3 — Best and worst field conditions

**Verdict: Partially functional.** Trafficability and weather wear math are live and observable, but the mud ×2.5 / frozen ×1.6 / forced ×1.5 multipliers are applied to the bound power unit, not the plow, and the forced multiplier is skipped on the normal override path (CP12-005, CP12-012).

## Evidence matrix

| Material claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| Best window = workable moisture, no ice; agent sees moisture/temperature/trafficability | `observe-views.ts:1282-1324` (`trafficable`, `soilWaterMm`, `soilTemperatureC`, `trafficabilityReason`, `fieldCapacityMm`), `weather.md:40` | source-verified | Observable | Pass |
| Trafficability refuses frozen (<2 °C) and ~95% field-capacity wet ground | `engine/soil.ts#isTrafficable`, `#soilTrafficabilityReason`; `scheduler/index.ts:549-565` | source-verified | Executed | Pass |
| Wet/frozen `till` order pauses (not silently runs) unless `trafficOverride` | `scheduler/index.ts:362-365,552,725,1048,1105` | source-verified | Recoverable | Pass |
| Mud ×2.5 / frozen ×1.6 wear multipliers | `machinery.ts#weatherWearMultiplier:95-118`, constants `:79,81` | source-verified | Executed | Partial (wrong unit) |
| Forced ×1.5 wear / ×1.1 fuel when work is forced | `machinery.ts:88-91`; `machinery-system.ts:168-173` (effectData only) | source-verified | Executed | **Fail (CP12-012)** |
| Fuel uplift on saturated/frozen ground | `machinery.ts#terrainFuelUplift:121-140`; `machinery-system.ts:446-454`; `scheduler/index.ts:1563-1575` | source-verified | Effective | Pass (power unit) |
| Wet chiselling smears/amplifies compaction | `crop-operations.ts:1095-1105` (`saturation > 0.85` → `+0.15`) | source-verified | Effective | Pass |
| Wear state records mud hours and wear delta | `machinery.ts#applyMachineWear:175-197` (writes `mudWorkHours`, `weatherWearDeltaPct`) | source-verified | Settled | Partial (CP12-005) |
| Alert names enabling tool | `observe-alerts.ts:945-946` (`get_field_status`), `:927-928` (`refuel`) | source-verified | Observable | Pass |

## Full trace

- **Public tool/action + schema.** `start_work_order` (`operation: 'till'`, `trafficOverride` admitted), `get_field_status` / `get_observation` reads (field water/temperature/trafficability), `activate_work_order`. Generated schemas from `input-schema-fallbacks.json` keys `start_work_order`/`get_field_status`.
- **Registration/availability predicate.** Scheduler tools in `tools/registry/scheduler.ts` (orders 10/12); observation tools in `tools/registry/observe.ts` (`observeToolEntries`). Phase `M/A/E` for actions, `*` for reads; no domain prerequisite.
- **Dispatcher path.** Standard `invokeTool` → `validateToolArgs` → handler; `trafficOverride` survives `normalizeToolArgKeys` unchanged.
- **Handler.** `createOperationWorkOrder` reads `trafficOverride` (`registry-work-orders.ts:191`) and stamps top-level `order.trafficOverride` (`:384`). `activateOperationWorkOrder` accepts the binding; `resolveMachineBinding` optionally reads `attachmentId`.
- **Engine mutation.** `runScheduler` pauses the order with reason `'weather'` when `!field.trafficable && !trafficOverrideFor(order)` (`scheduler/index.ts:549-565`), so a rejected/paused order consumes no fuel or wear. Forced work enters `postWorkOrderCosts` with weather context (`scheduler/index.ts:1563-1575`), and `machinery-system.ts:174-203` computes wear/fuel from `workWeatherContext` (`machinery-system.ts:97-140`).
- **Scheduler/Night caller.** `createMachinerySystem` tick pass (`machinery-system.ts:144-309`); `applyMachineColdExposure`/`applyMachineLayUp` at Night (`:307-308`).
- **Persisted state + invariants.** `machine.mudWorkHours`, `machine.weatherWearDeltaPct`, `machine.condition`, `resaleValueCents` recomputed via `withRecomputedResale` (`machinery.ts:286-297`); work-order pause reason `weather`; `assertStateInvariants` guards machine/order identity.
- **Observation/alert.** `buildObservationContext` exposes `trafficable`, `soilWaterMm`, `soilTemperatureC`, `fieldCapacityMm`, `trafficabilityReason` (`observe-views.ts:1282-1324`); machine mud-hour and cold-risk alerts with `get_field_status`/`refuel` enabling tools (`observe-alerts.ts:927-946`).
- **Ledger/NAV settlement.** Weather-driven wear lowers condition and resale (NAV) through the single-writer condition path; forced work adds fuel cents through `postWorkOrderCosts` (`:1212-1254`). No caller-controlled weather label: all factors derive from persisted soil and seeded weather (`workWeatherContext`, `weatherForRunDay`).
- **Evidence class:** source-verified; no runtime probe.

## Gaps carried forward
CP12-005 (wrong wear unit), CP12-012 (forced multiplier skipped). See `findings-and-fixes.md`.
