# Stage 2 — Baseline snapshot

## Question

At the start of a `--seed 1` season, what id sets exist, and can the harness snapshot all of them and validate the opening state?

## Intended contract (docs)

`lat.md/architecture.md#Run lifecycle` says `createRun` builds the opening `FarmState` from the catalog and run config; `lat.md/state-model.md#Core and extensions` says FarmState is core plus optional seams, and `lat.md/simulation.md#Farm state and invariants` says one aggregate state model is guarded by a single fail-fast gate. `lat.md/invariants.md#Invariant hub` says invariants run on every validated tick and on every persisted read.

## What works

- `bun …/baseline.ts` created a run with `seed:'1'` and obtained a complete opening snapshot: clock `0:1:morning:0`, cash `10,000,000` cents, 408 registered tools.
- Id sets at baseline (`collect()` in `fullseason.ts`): parcel `home_place_40`; field `F-001`; 10 machines named from the catalog (`utility_tractor_75`, `row_crop_tractor_150`, `planter_8row`, `combine_class7`, `grain_header_20ft`, `corn_header_8row`, `grain_truck_25t`, `sprayer_pull_60ft`, `chisel_plow_12ft`, `field_cultivator_15ft`); 6 structures (`barn`, `machine_shed`, `grain_bin_hopper`, `fuel_tank`, `water_system`, `perimeter_fence`); inventory `L-001..L-004`; herd `H-001`; apiary, work orders, notices, scheduled items, obligations, events and term loans all empty.
- `assertStateInvariants(run.state)` returned ok on the opening state; `bun run farmbench smoke --seed 1` exited 0 with `stateHash e4f7b0d0…`.
- The harness can snapshot all 13 collections plus `boundMachineIds`/`boundOperatorIds` (`work-orders.ts#boundMachineIds:1253`, `#boundOperatorIds:1268`) at any session state via `sessionState(session)`.

## What is broken or missing for an AI agent

- **The id namespaces are inconsistent from tick zero.** Catalog-provided ids (`home_place_40`, `utility_tractor_75`, `barn`) are unprefixed names, while engine-minted ids use `F-001`, `L-001`, `H-001`. No single rule explains which entities get which shape, so an agent cannot infer identity or ordering from an id string.
- **No agent-visible id inventory.** The baseline snapshot required direct `sessionState()` access. `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation`) publishes no id-set view; a tool-calling agent cannot list or compare ids to detect a collision itself.
- `ID_PREFIXES` defines `implement`, `bin`, `policy` and `document` kinds that have no corresponding top-level collection in `assertUniqueIds`, so four documented "id kinds" are not covered by the uniqueness hub.

## Fix

1. Add a read-only `get_id_inventory` tool to `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` that returns every id set (13 collections plus bound machine/operator) and a boolean global-uniqueness flag, so an agent can observe collisions through its tool surface.
2. Normalize catalog-derived entity ids to the branded scheme at load time (or document the two namespaces explicitly in `lat.md/core-primitives.md#Identifiers`).

## Evidence citations

`--seed 1` probe `baseline.ts` output; `fullseason.ts#collect()`; `src/farmbench/engine/facade.ts#createRun:90`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants:89`; `src/farmbench/engine/scheduler/work-orders.ts#boundMachineIds:1253`, `#boundOperatorIds:1268`; `lat.md/architecture.md#Run lifecycle`.
