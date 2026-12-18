# Stage 2 — Resource derivation: does `capacityResourcesForState` reflect live real slots?

**Verdict: PARTIAL.** It is live and mostly state-derived; it counts one class of unbindable
machine as a slot.

## Works

`src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` (`:343-408`):

- crew = `1 + employed hands` (`:348-352`, `:389`); `base.crew` is never a phantom slot.
- machines = serviceable delivered fleet minus grounded, excluding yard-only `construct`
  implements when a catalog is supplied (`:372-394`).
- trucks = serviceable units whose `equipmentId` starts with `grain_truck` (`:219-234`, `:381-383`, `:398`).
- `nightLights`, fatigue-derived multiplier, slip risk and clamped `sleepDebt` are read from state
  (`:400-406`; `fatigueCapacityMultiplier` `:106-122`, `capacitySlipRisk` `:128-139`,
  `CAPACITY_SLEEP_DEBT_CAP` `:98`).

**Live callers (from grep, current source):** `scheduler/index.ts#runScheduler` `:676`,
`scheduler/index.ts#createSchedulerSystem` `:2292`, `runner/dispatcher.ts` `:429` and `:1539`,
`tools/registry-work-order-activation.ts` `:155`, `tools/registry-work-orders.ts` `:2721`,
`tools/registry-work-order-zones.ts` `:279`, `tools/registry/scheduler.ts` `:201`,
`tools/registry/animal-care.ts` `:171` and `:491`, `engine/herd-work.ts` `:212`,
`engine/observe-views.ts` `:2115` and `:5325`, `capacity.ts#capacityTruthView` `:1044`.
So the helper is **not** dead. This matches `lat.md/scheduler.md#Capacity` and
`lat.md/scheduler.md#Economy, information and capacity`.

## Broken / missing for an AI agent

- **Service-overdue machines counted as slots.** The serviceable filter (`:372-379`) checks
  `condition > 0`, `!outOfService`, `!laidUp`, `machineDelivered` — but **not**
  `machineServiceOverdue`. Meanwhile
  `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` refuses the same
  machine with `DUE_SERVICE` (`machine-capability.ts:246-256`). The capacity tool therefore
  advertises a machine slot that no activation/dispatch will bind. An agent that acts on
  `get_action_capacity.machines` will see its order queued/refused with no matching slot freed.
- `capacityResourcesForState` ignores a caller-supplied `base.trucks` entirely and returns
  `base.machines` only when the fleet is empty; this is documented as a fallback/floor
  (`lat.md/scheduler.md#Capacity`) but is not exposed as such in the tool data.
- `capacityTruthView` (`:1039-1083`) is called only internally by
  `capacityWithChoreReserve` (`:801`) to read `choreReserveHours`; no agent tool exposes its
  `dispatchSlots` or `governingConstraint` (F3).

## Fix

Add `!machineServiceOverdue(machine)` to the serviceable filter in `capacityResourcesForState`
(`:372-379`), reusing the same predicate as `machineCapabilityVerdict`, so reporting and dispatch
share one definition of "serviceable". Publish `governingConstraint` through `get_action_capacity`.
