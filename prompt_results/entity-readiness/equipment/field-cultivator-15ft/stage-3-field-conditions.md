# Stage 3 — Best and worst field conditions

**Stage verdict: Fully functional at source level.** Workable-moisture passes and frozen/wet refusal are real gates with priced consequences; runtime not re-probed.

## Persona trace

The agent reads field water/temperature/trafficability before committing a 4.6 m pass; a waterlogged or frozen field is refused (or, with explicit `trafficOverride`, worked with higher wear/fuel).

### Evidence matrix

| Trace element | Exact source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| Public tool / action + schema | `get_field_status` / `observabilityToolEntries` (`tools/registry/observability.ts:290-319`) returns `soilWaterMm`, `soilTemperatureC`, `trafficable`, `trafficabilityReason`, `tillageSystem`, `compaction`, `residueKgHa`, `weedSeedbank`; `start_work_order` schema admits `trafficOverride` | source-verified | Exposed / Observable | Pass |
| Registration / availability predicate | `observabilityToolEntries` (`tools/registry.ts:68`) and work-window tools (`registry/work-windows.ts`) registered once; `start_work_order` M/A/E | source-verified | Exposed | Pass |
| Handler | `createOperationWorkOrder` (`registry-work-orders.ts:184-235`) applies `workWindowGate` for spray/harvest; for `till` it relies on the scheduler trafficability gate; `trafficOverride` stamped on order (`:191,384`) | source-verified | Executed | Pass |
| Engine mutation | `runScheduler` (`scheduler/index.ts:549-565`) pauses active orders on `!field.trafficable` unless `trafficOverrideFor(order)` (`:361-366`); queued orders skip non-trafficable fields (`:722-729`); `isTrafficable`/`soilTrafficabilityReason` (`soil.ts:462-472,630-632`) gate on frozen `temperatureC < 2` and saturated water/WFPS | source-verified | Effective | Pass |
| Scheduler / Night caller | `createMachinerySystem.run` (`machinery-system.ts:150-181`) builds `MachineWeatherContext` from soil/weather (`workWeatherContext`, `:97-140`); `weatherWearMultiplier` mud ×2.5, frozen ×1.6, forced ×1.5 (`:95-118`, constants `:75-91`); `terrainFuelUplift` mud 0.15/frozen 0.05/forced 0.10 (`:121-140`); forced context in `scheduler/index.ts:1180-1201` | source-verified | Effective | Pass |
| Persisted state + invariants | `field.trafficable`, soil `waterMm`/`temperatureC` persisted (`state/field-state.ts`); `WorkOrderState.trafficOverride` (`work-orders.ts:321-322,453-456`) | source-verified | Settled | Pass |
| Observation / alert | `FieldObservation` includes `trafficabilityReason` (`observe.ts:509-549`); `workWindowAlerts` feed `buildObservation` (`lat.md/weather#Work windows`) | source-verified | Observable | Pass |
| Ledger / NAV settlement | Forced work extra mud wear/fuel priced at completion (`scheduler/index.ts:1563-1585`: `tillageFactor`, `weatherWearMultiplier`, `postWorkOrderCosts`) | source-verified | Settled | Pass |

## Full trace

1. **Public tool/action + schema**: `get_field_status` and the compact observation disclose soil water, temperature and trafficability reason before the pass; `trafficOverride` is an explicit, recorded choice.
2. **Registration/availability**: both tools registered once; no state predicate hides them.
3. **Handler → engine mutation**: a non-trafficable field pauses (not silently accepts) an active `till` order with reason `field not trafficable`; queued orders are skipped until conditions clear.
4. **Scheduler/Night caller**: mud/frozen/forced wear multipliers and fuel uplifts are live in both the per-tick machinery wear calculation and the completion cost posting.
5. **Persisted state/invariants**: trafficability and the override stamp survive ticks; invariants require bound machine/operator but allow paused weather orders.
6. **Observation/alert**: the refusal is specific and the agent can see why; forced work is visibly more expensive.
7. **Ledger/NAV**: extra mud wear posts to `repairs`, extra fuel to `fuel`, balanced against cash.
8. **Evidence class**: all `source-verified`.

## Gate assessment

Exposed / Reachable / Executed / Effective / Observable / Settled: **Pass**. Repeatable: source-pass (deterministic soil/weather streams), runtime not re-probed. Note: the trafficability gate uses `field.trafficable` persisted by agronomy; forced override deliberately bypasses it with priced consequences, matching the design intent.
