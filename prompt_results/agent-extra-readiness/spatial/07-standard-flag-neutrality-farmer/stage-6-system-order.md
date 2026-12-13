# Stage 6 — System order

Question: confirm `CANONICAL_SYSTEM_ORDER` is unchanged and no realism system enters a standard tick.

## Source evidence

- `CANONICAL_SYSTEM_ORDER` (`src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`) is a fixed sixteen-slot list: clock, then twelve physics systems (climate, scheduler, agronomy, livestock, ...), then reporting/scoring slots.
- `validateSystemOrder` rejects unknown, duplicate or out-of-order systems before a tick, and `assertSameSystemSet` demands an exact name match when `expected` is supplied (`tick.ts#runTick`, `lat.md/simulation.md#Tick ordering`).
- `createStandardSystems` (`src/farmbench/engine/systems.ts#createStandardSystems`) is the only assembler, and `catalogSystemOptions` accepts a ruleset id but does not use it (`lat.md/architecture.md#Run lifecycle`).
- No code appends a system based on a spatial flag: the grid step is inside the agronomy system (`agronomy.ts:2219`), not a separate slot.

## What is missing

- Nothing for order stability. There is no "standard tick" versus "realism tick" distinction to test; every run has the same system set.

## Assessment

The system order is frozen and flag-independent, and the grid is a step inside agronomy rather than an added system. Correct by inspection; not probed.

Runtime behavior: **not re-probed**.
