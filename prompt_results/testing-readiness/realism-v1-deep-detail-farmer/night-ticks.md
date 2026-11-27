# Night ticks

Scope: where grid/detail work sits relative to `CANONICAL_SYSTEM_ORDER`, and whether `runTick` fails loudly on system-set divergence.

## Reachable and verified

- `CANONICAL_SYSTEM_ORDER` (`src/farmbench/engine/tick.ts:18-34`) fixes `clock → climate → events → scheduler → agronomy → livestock → apiary → machinery → labor → markets → supplyShocks → competitors → finance → scoring → observation`. `clock` is advanced by `runTick`; `scoring`/`observation` are reporting passes with no factory.
- `runTick` (`:71`) advances the clock, runs systems in order, then checks invariants; `assertSameSystemSet` (`:104`) throws on missing/extra systems, and `validateSystemOrder` (`:121`) throws on unknown/duplicate/out-of-order systems. Probe: supplying an expected 4-system subset against the real 7-system standard set threw `tick systems must match the expected set exactly; missing [], extra [machinery, labor, markets]`; a matching set passed.
- The grid tick is **not a named system**. It is invoked at the tail of the agronomy slot: `createAgronomySystem` calls `applyGridTickToState` (`agronomy.ts:1082`), which returns input state by reference when `gridTickEnabled(state)` is false (`grid-tick.ts:209-214,670`). `gridTickEnabled` returns false for `standard`, otherwise requires a field with both `gridRef` and `zones`. Probe: realism/cellM1 produced dirty chunk stats each M/A/E tick (`dirtyBefore:52`, `cells:161800`, `fieldQDay:1`); night close cleared dirty chunks.
- The detail tick is likewise **not a named system**: it runs inside the livestock slot via `advanceHerdDetail` (`livestock-tick.ts:1010-1015`) when `detail !== 'herd'`.
- `GRID_TICKS_PER_YEAR = 1460` (`grid-tick.ts:102`) matches four phases × 365 days.

## Not reachable / caveats

- The prompt's phrasing "grid-tick and detail-tick systems run in canonical order" is only transitively true: they inherit order from the agronomy/livestock slots. There is no `gridTick`/`livestockDetail` entry in `CANONICAL_SYSTEM_ORDER`, `standardSystemNames`, or `createStandardSystems` (`systems.ts:106-178`), so the divergence guard does **not** independently assert their presence. This is a documentation-precision gap, not a proven physics break.
- `end_phase` is rejected in the `reflection` phase with `PHASE_NOT_ALLOWED` (probe5), so multi-day advance must use `end_day`; that is expected phase gating.
- Night tick on a gridded field with no crop stand clears dirty chunks without refreshing the checksum (`grid-tick.ts:736-752`), so `lastGridTickStats()` reported checksum `7b95519d` while `snapshotFieldGrid` reported `d4a81213` (probe6). Diagnostics-only; the persisted snapshot is internally consistent.

## Classification

**Guarded** for ordering/divergence. **Partial** for independent observability of grid/detail ticks as systems.

## Sources

- Design: `lat.md/simulation#Tick ordering`, `lat.md/design-decisions#Comparability contracts`, `lat.md/spatial-realism#Grid truth`, `lat.md/spatial-realism#Parallel determinism and caching`, `lat.md/spatial-realism#Grid snapshots`, `lat.md/simulation#Phase clock`.
- Code: `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`, `#runTick`, `#assertSameSystemSet`, `#validateSystemOrder`; `src/farmbench/engine/systems.ts#createStandardSystems`, `#standardSystemNames`; `src/farmbench/engine/agronomy.ts:1076-1086`; `src/farmbench/engine/spatial/grid-tick.ts#gridTickEnabled`, `#applyGridTickToState`, `#GRID_TICKS_PER_YEAR`; `src/farmbench/engine/livestock-tick.ts#advanceHerdDetail` call site.

## Probe evidence

`probe1` grid-tick stats; `probe2` divergence guard and canonical order; `probe5` dispatcher tick sequence; `probe6` night-close checksum nuance.
