# Stage 4 — Capacity purchase

Buying a machine or hiring crew must persist a state mutation that the capacity derivation observes.

## Intent (docs)

`lat.md/machinery-labor.md#Contractor capacity` describes machinery and hired crew contributions to capacity; `lat.md/scheduler.md#Capacity` says buying kit or hiring crew raises slots.

## Source-verified

- `buy_machine` is registered at `tools/registry/machinery.ts:864-899`; it resolves the catalog equipment, checks tier qualification, posts cash and calls `buyMachine(...)` at `:1302`, appending a `MachineState` to `state.machinery.machines`. New large/specialist kit carries a catalog lead time (`:869`), so it is not `machineDelivered` until arrival — `capacityResourcesForState` correctly excludes it until then (`capacity.ts:219`).
- `hire_worker` is registered at `tools/registry/labor.ts:311`; the worker record is created with `employed: true` at `:593-605` and appended to `state.labour.workers` after the hiring-cost check (`:590`).
- Both predicates are exactly what capacity reads: `state.machinery.machines` (`capacity.ts:212`) and `state.labour.workers[].employed` (`:199-202`).

## Verdict

**Functional.** Both purchases are real state mutations through public tools and feed the same state that capacity derives from. The lead-time nuance is disclosed in the tool description and surfaced through `get_action_capacity`.
