# Stage 3 — Best and worst yard conditions

**Stage verdict: Partially functional.** The generic mud/frozen/forced wear and fuel model is real and live for *field work orders*, and pad/trafficability state is observable. But no mixing order passes through it: the mixer has no yard-pad or feed-condition seam, so the "forced job with a recorded consequence" choice does not exist for ration mixing (TM-05, TM-10).

## Evidence matrix

| Check | What current source shows | Symbol (`file:line`) | Class |
|---|---|---|---|
| Mud ×2.5 | `MUD_WEAR_MULTIPLIER = 2.5` applied when water fraction ≥ 0.85 | `src/farmbench/engine/machinery.ts:75,79,106-117` | source-verified |
| Frozen ×1.6 | `FROZEN_WEAR_MULTIPLIER = 1.6` when temp < 2 °C or freezing flag | `src/farmbench/engine/machinery.ts:77,81,101-114` | source-verified |
| Forced ×1.5 | `FORCED_WORK_WEAR_MULTIPLIER = 1.5` multiplied when `trafficOverride` | `src/farmbench/engine/machinery.ts:89,115-117` | source-verified |
| Applied to real work | `applyMachineWear` uses `weatherWearMultiplier`; scheduler posts wear × `weatherWearMultiplier` | `src/farmbench/engine/machinery.ts:175-198`, `src/farmbench/engine/scheduler/index.ts:1563-1585` | source-verified |
| Fuel uplift for bad ground | Mud +15%, frozen +5%, forced +10% via `terrainFuelUplift` | `src/farmbench/engine/machinery.ts:121-140,85-91` | source-verified |
| Pad/trafficability visible before committing | `observedConditionsForOrder` and `get_field_status`/work-window reads expose trafficability and reason | `src/farmbench/engine/scheduler/index.ts:336-365`, `src/farmbench/tools/registry/observability.ts` | source-verified |
| `trafficOverride` is caller choice priced into order | `WorkOrderEffectData.trafficOverride` set at creation, read by scheduler and weather context | `src/farmbench/tools/registry-work-orders.ts:190-191,384`, `src/farmbench/engine/scheduler/index.ts:362-365,1575-1578` | source-verified |
| Feed-condition gate (frozen silage, soaked hay, caked feed) | No such gate in `mix_tmr` or `evaluateRation`; `mixingPadContained` belongs to fertilizer orders | `src/farmbench/tools/registry/inputs.ts:486-614`, `src/farmbench/tools/registry-work-orders.ts:607-616` | source-verified (defect TM-10) |
| Mixer-specific pad state | No `pad` field on MachineState; no mixer yard condition passed to `weatherWearMultiplier` | `src/farmbench/engine/state/land-state.ts:34-79`, `src/farmbench/engine/machinery-system.ts:174-182` | source-verified (defect TM-05) |

## Full trace

- **Public tool / action + exact schema.** `start_work_order` admits `trafficOverride` and `fieldId` (fallback keys in `src/farmbench/tools/input-schema-fallbacks.json`). `mix_tmr` admits only component-lot keys (which are additionally absent from its provider schema — TM-02) and has no pad/condition/quality argument.
- **Registration / availability predicate.** Wear/fuel helpers are pure exports, not tools; their only live callers are the scheduler and machinery systems (`src/farmbench/engine/machinery-system.ts:174-203`, `src/farmbench/engine/scheduler/index.ts:1563-1585`). `mix_tmr` is gated on `hasDomain(state, 'livestock')` (`src/farmbench/tools/registry.ts:485-516`).
- **Handler.** `createOperationWorkOrder` records `trafficOverride: true` on the order and uses `field.trafficable || trafficOverride` in the work-window gate (`src/farmbench/tools/registry-work-orders.ts:214-235,384`). `mix_tmr` reads no weather, soil or pad state.
- **Engine mutation.** Bad-ground work adds `mudWorkHours`/`weatherWearDeltaPct` to the machine and reduces condition through `applyMachineWear` (`src/farmbench/engine/machinery.ts:189-196`); fuel is burned at `machineFuelBurnL(hours, rate, uplift)` (`machinery.ts:970-995`, `machinery-system.ts:192-203`). No comparable mutation occurs during mixing.
- **Scheduler / Night caller.** `createMachinerySystem` builds `MachineWeatherContext` from field weather and order `fieldId` (`src/farmbench/engine/machinery-system.ts:174-182`); `applyFuelColdNotice`/`applyFuelReserveNotices` publish notices (`machinery-system.ts:864-955`).
- **Persisted state + invariants.** `mudWorkHours`, `weatherWearDeltaPct`, `layUpYearIndex` are bounded numeric seams on MachineState (`src/farmbench/engine/state/land-state.ts:34-79`); `buildObservation.infrastructure.machines` reports `mudWorkHours` (`src/farmbench/engine/observe.ts:1433-1447`).
- **Observation / alert.** `observe-alerts.ts:940-946` emits a mud-work alert pointing at `get_field_status`; `buildObservation` includes pad/trafficability through the work-window view. No alert tells the agent that silage is frozen or hay is soaked before `mix_tmr`.
- **Ledger / NAV settlement.** `postWorkOrderCosts` charges fuel including terrain uplift (`src/farmbench/engine/scheduler/index.ts:1212-1259`); wear reduces condition and therefore `resaleValueCents` via `withRecomputedResale` (`src/farmbench/engine/machinery.ts:286-297`). No terrain charge exists on the ration path.
- **Exact symbols / evidence class.** All **source-verified**; runtime consequence of a forced mixed job is **not re-probed** because no such job exists in source.
