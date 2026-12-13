# Stage 1 - Identity, catalog and acquisition

Verdict: **Fully functional** (source-verified).

## Claim under test

The barn is 2,000 sq_ft at condition 70 with 2,500,000c resale; the machine shed is 3,000 sq_ft at condition 70 with 2,000,000c resale. `STRUCTURES` and `StructureState` resolve each as a distinct structure with persisted footprints, conditions and resale; construction/acquisition debits cash and owner hours once; the ids are not aliases; a second build cannot mint an unpriced or duplicate structure; the structures appear in `availableToolsForState` only when prerequisites are met.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Barn | `src/farmbench/engine/scenario.ts` 120-128: `{id: barn, name: Barn, capacity: 2000, capacityUnit: sq_ft, condition: 70, resaleValueCents: 2500000}` | source-verified |
| Machine shed | `scenario.ts` 129-136: `{id: machine_shed, name: Machine shed, capacity: 3000, capacityUnit: sq_ft, condition: 70, resaleValueCents: 2000000}` | source-verified |
| Structure state | `src/farmbench/engine/state/storage-state.ts#StructureState` 11-37 | source-verified |
| Distinct ids | Two separate entries; no alias map collapses them; `barnCapacityLossHead` keys only `barn` and `coveredShedForNightLayUp` only `machine_shed` | source-verified |
| Build path | `src/farmbench/tools/registry/structures.ts#build_structure` (order 46.7) with `STRUCTURE_BUILD_SPECS`, `DUPLICATE_STRUCTURE`, cash/size bounds, owner hours and one ledger post | source-verified |
| Persistence | Structures are part of `FarmState` and survive ticks/snapshots | source-verified |
| Tool availability | `build_structure` is a registry entry in the operations domain, phase M/A/E | source-verified |

## Notes

- The opening barn and shed are persisted assets, not catalog-only descriptions.
- `build_structure` refuses a second barn/shed with the same fixed id (`DUPLICATE_STRUCTURE`), so duplicate ids cannot be minted.
- No runtime build was probed.
