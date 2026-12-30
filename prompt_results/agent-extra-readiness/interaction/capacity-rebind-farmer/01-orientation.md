# 01 Orientation — what the agent can see before investing

**Verdict:** partially works. Both capacity readouts exist and publish live numbers before any purchase, but they disagree on yard-only kit and neither names the binding constraint.

**Evidence:** `source-verified`, `runtime-probed` (`probe-01`, `probe-04`).

## What the agent can call

- `get_action_capacity` — `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries` (entry `get_action_capacity`, line 194). It calls `capacityResourcesForState(state, context.capacityResources, context.catalog.equipment)` (line 201), `phaseCapacity` (line 213), and `resolveOverheadReserveHours` (line 214), and publishes `windowHours`, `crewHours`, `availableCrewHours`, `overheadReserveHours`, `crew`, `effectiveCrew`, `machines`, `trucks`, `boundMachines`, `schedulableMachines`, `schedulableCrew`, `bindableCrew`, `schedulableBindableCrew`, queue depth and `pausedOrders`.
- `get_observation` — `src/farmbench/tools/registry/observe.ts:328` invokes `buildObservation`; its tail builds a `capacity` slice (`src/farmbench/engine/observe-views.ts:7918-7978`) with `machineSlots`, `crewSlots`, `truckSlots`, `truckHours`, current `phase` and a four-entry `phases[]` board.
- `get_fields` / `get_work_orders` / `get_notices` expose field and queue context. `lat.md/scheduler.md:63` and the provider prompt (`src/farmbench/providers/prompt.ts:158`) tell the agent to call `get_action_capacity` before hiring or committing a big plan.

## Baseline readings (seed 1, day 1 morning)

`probe-01-capacity-orientation.seed1.out`:

| Readout | Value |
|---|---|
| `get_action_capacity` | `crew: 1`, `machines: 10`, `trucks: 1`, `crewHours: 6`, `schedulableCrew: 1`, `schedulableMachines: 10` |
| `get_observation.capacity` | `crewSlots: 1`, `machineSlots: 10`, `truckSlots: 1`, `crewHours: 6` |
| Per-phase board (obs) | morning 6 h / afternoon 5 h / evening 4 h / night 9 h, with daylight overlap reflected in `fieldHours` |

So orientation is live before any purchase: `phaseCapacity` reacts to the clock, daylight and the fleet.

## Defects found

### 1. Observation and action capacity disagree on yard-only machines (F-01)

`buildObservationTail` calls `capacityResourcesForState(state)` with **no catalog** (`src/farmbench/engine/observe-views.ts:7920`), and `get_observation` (`observe.ts:328`) does not pass `context.catalog` into `buildObservation` at all. `get_action_capacity` and the scheduler pass `catalog.equipment`, which excludes construct-only `skid_loader*` rows via `isYardOnlyMachine` (`capacity.ts:320`).

Probe: after buying a used `skid_loader_bucket` (75,000¢, lead 0):

- `get_action_capacity.machines` = **10** (unchanged; correct for dispatch)
- `get_observation.capacity.machineSlots` = **11** (wrong: a yard-only bucket became a field slot)

### 2. No binding-constraint readout; `capacityTruthView` has no live caller (F-02)

`lat.md/scheduler.md:55` states `capacityTruthView` / `governingConstraintForWorkOrder` publish `{kind, limitingValue, detail}` and "the UI reads the label; it never recomputes it". In the current tree:

- `capacityTruthView` (`capacity.ts:1052`) has exactly one caller — `capacityWithChoreReserve` (`capacity.ts:814`) — which reads only `choreReserveHours`.
- `governingConstraintForWorkOrder` (`capacity.ts:981`) is called only by `capacityTruthView`.
- `rg "capacityTruthView|governingConstraint" src` returns only `capacity.ts`; neither `src/_astro` nor `src/_elysia` reads it.

Probe 04 confirms `get_action_capacity` keys contain neither `governingConstraint` nor `bindingConstraint`. On the seed-1 farm the binding limit is crew (10 machine slots vs 1 crew slot), but the agent has to infer that by comparing two counters.

### 3. `machineSlots` conflates implements with power units (F-06)

`capacityResourcesForState.machines` (`capacity.ts:404`) counts every serviceable machine row less grounded units; only construct-only rows are excluded. The seed-1 fleet has 10 rows (2 tractors, 1 combine, planter, 3 headers, sprayer, chisel plow, cultivator, truck) and reports `machines: 10`. Buying a used `subsoiler` (a pulled implement) raises `machines` 10 → 11 (probe 01). That is not a power-unit count and can mislead a capacity-investment decision.

## Fixes

1. Thread the catalog into the observation tail: `buildObservationTail` → `capacityResourcesForState(state, undefined, options.catalog?.equipment)`, and pass `catalog: context.catalog` from `observe.ts:get_observation`. Also add `catalog?.equipment` to the `capacityResourcesForState` calls in `registry-work-order-activation.ts:168`, `registry-work-order-zones.ts:279`, and `registry-work-orders.ts:2910`.
2. Publish the governing constraint on `get_action_capacity` (for example `constraint: { kind: 'crew' | 'machine' | 'implement' | ..., limitingValue }` built from `availableSlotsFor` and `machineCapabilityVerdict`) or expose `capacityTruthView` through an observation slice. That is the only way the documented `governingConstraint` promise is kept.
3. Either count only power units for `machineSlots` (`power_hp` present / `mount !== 'tractor'`) or rename the field to `equipmentSlots` and publish a separate `powerUnitSlots` so the agent can see the real dispatch ceiling.
