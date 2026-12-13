# Stage 1 - Identity, catalog and acquisition

Verdict: **Partially functional** (source-verified). Finding FS-04.

## Claim under test

`fuel_tank` is 2,000 L at condition 80 with 300,000c resale; `water_system` is one farmstead unit at condition 70 with 500,000c resale. `STRUCTURES`/`StructureState` resolve both as distinct persisted assets; acquisition/build debits cash and owner hours once; the two are not aliases; a second acquisition cannot mint an unpriced or duplicate asset; both appear in `availableToolsForState` under the right prerequisites.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Fuel tank | `src/farmbench/engine/scenario.ts` 145-152: `{id: fuel_tank, capacity: 2000, capacityUnit: L, condition: 80, resaleValueCents: 300000}` | source-verified |
| Water system | `scenario.ts` 153-160: `{id: water_system, capacity: 1, capacityUnit: farmstead, condition: 70, resaleValueCents: 500000}` | source-verified |
| Distinct records | Two separate `StructureState` entries; `waterSystemStatus` finds only `water_system`; fuel paths only `fuel_tank` | source-verified |
| Structure state | `src/farmbench/engine/state/storage-state.ts#StructureState` 11-37 | source-verified |
| Build paths | `build_structure` (`src/farmbench/tools/registry/structures.ts` 345+) offers only barn, machine_shed, grain_bin_hopper, flower_cooler; no fuel_tank/water_system build | source-verified |
| Infrastructure registration | `register_infrastructure_asset` (`registry/infrastructure.ts` 136+) registers assets (well, pump, generator, ...) with cash, but does not create a utility structure | source-verified |
| Duplicate guard | `sell_structure` removes by id; the fixed opening ids cannot be duplicated by any tool | source-verified |

## FS-04 (Medium): the two utilities cannot be rebuilt

There is no acquisition path for a `fuel_tank` or `water_system` structure. They exist at opening; `build_structure` rejects them as unknown kinds, and `register_infrastructure_asset` creates infrastructure assets (e.g. `well`, `pump`), not the 2,000 L tank or the farmstead water structure. Selling either is therefore irreversible, and a run that loses the tank to a deliberate sale can never restore fuel storage (see FS-01 for the delivered-lot consequence).

Fix: add `fuel_tank` and `water_system` to `STRUCTURE_BUILD_SPECS` (with the same cash/owner-hour debit) or refuse their sale with `enablingTool` that can rebuild them. Positive regression: after selling the emptied tank, a build restores the 2,000 L structure and fuel deliveries work again. Negative: a duplicate build is refused while the structure exists.

## Notes

- Capacity, condition and resale are persisted values, not persona text.
