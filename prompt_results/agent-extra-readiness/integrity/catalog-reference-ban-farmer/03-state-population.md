# Stage 3 — State population

## Question

Do the tools that copy catalog data into state store only copied ids/values, never object references?

## Intended contract (docs)

`lat.md/state-seams.md#Catalog references:31-35` says `collectObjectReferences` walks by object identity and `sharedCatalogReferences` finds objects shared with a loaded bundle. `lat.md/state-model.md#Core and extensions:7-11` says extended seams are assembled canonically. `tests/property/engine/state-canonical.test.ts:132-161` asserts opening state holds no catalog object references, rejects a deliberately embedded catalog record, and shows mutating a catalog clone after construction does not change state.

## What works

- Opening state is clean. Seed-1 probe: `sharedCatalogReferences(run0.state, run0.catalog).length === 0`; the full state graph contains 151 objects (`collectObjectReferences` result).
- Tool-driven population stores ids/scalars. `plant_field` with `field_id/crop/seed_units/machine_id/operator` returned `OK` and wrote `state.fields[0].cropStand = { cropId: 'corn', stage: 'emergence' }` (after two phase settlements); `sharedRefsAfterPlant: 0`. Inventory, machines, and herds carry `productId`/`machineId`/`speciesId` strings from `src/farmbench/engine/scenario.ts#buildStartingState`.
- The catalog definitions remain distinct: `get_crop_guide` returns `gddTarget: 1425` from the register, while state holds only the `cropId: 'corn'` string.

## What is broken or missing for an AI agent

- **One state population path copies a catalog array by identity.** `src/farmbench/engine/events.ts#createEventSystem:84` builds an `EventState` on each tick with `affectedSystems: definition.affected_systems` at line 137, where `definition` is an element of `catalog.events.events` — a live catalog record. This is a state field typed as a catalog object (`readonly string[]`) rather than a copied id list.
- **Live caller chain:** `createRun` (`facade.ts:90`) / `createSession` (`dispatcher.ts:360`) take `run.catalog.events`; `createSession` passes `events: run.catalog.events` at `dispatcher.ts:394` and `endPhase` at `facade.ts:249`; `createStandardSystems` calls `createEventSystem(options.events)` at `systems.ts:151`; the TickSystem `run` writes the alias at `events.ts:137` into `state.events[]`.
- **Probe-confirmed:** at tick 101, `state.events[0].affectedSystems === catalog.events.events[23].affected_systems` (contents `['apiary','livestock','agronomy']`); by tick 1460 there are three aliases (`events[23]`, `events[7]`, `events[2]`). The guard, had it been called, would reject with `TypeError: farm state embeds 1 catalog object reference(s)`.
- The property test only checks opening state (`state-canonical.test.ts:132-134`); it never runs ticks, so the leak passes CI unnoticed.

## Fix

1. Copy the catalog array at the write site: change `events.ts:137` to `affectedSystems: [...definition.affected_systems]` (the field is `readonly string[]`; a shallow copy restores the ban and keeps canonical hashing stable).
2. Add a property assertion after N phase ticks (not just opening state): `expect(sharedCatalogReferences(run.state, run.catalog)).toEqual([])`.
3. Optionally make `EventState.affectedSystems` a branded/copied `readonly` tuple type so a future direct assignment from a catalog record is a compile error.

## Evidence citations

`src/farmbench/engine/events.ts#createEventSystem:84,127-141`; `src/farmbench/engine/systems.ts#createStandardSystems:145,151`; `src/farmbench/runner/dispatcher.ts#createSession:360,394`; `src/farmbench/engine/facade.ts#endPhase:232,249`; `tests/property/engine/state-canonical.test.ts:130-161`; `--seed 1` probe fields `statePopulation.*`, `leak.tick101/tick1460`.
