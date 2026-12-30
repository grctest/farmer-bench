# Interaction with crops, livestock and storage.

## Scope

The barn's output is housing capacity; the shed's output is protected machinery. Verify a failed barn's 20-head capacity loss actually changes the herd's ability to be housed and any dependent production, that livestock cannot be left unhoused without a consequence, and that a machine stored in the shed can still be drawn out to harvest or haul grain. Check that the same structure cannot be simultaneously sold and used for housing, and that stored machinery cannot be counted twice in inventory.

## Evidence matrix

| Claim | Source | Evidence class | Result |
|---|---|---|---|
| Failed barn reduces usable housing | `invokeMoveHerd` / `invokeCreateHousing` via `barnCapacityLossHead` and `FAILED_BARN_CAPACITY_LOSS_HEAD` | source-verified + in-process source evaluation | Passes; 100 → 80, 85-head move refused with `HOUSING_FULL` |
| Barn condition drives housing/shelter seams | `src/farmbench/engine/housing.ts#herdHousingSeams` sets `shelterKind: 'barn'` for confinement/freestall | source-verified | Passes |
| Dependent production reacts | `shelterKind` + housing occupancy feed livestock care / heat / fox-raid seams | source-verified | Passes at source level |
| Unhoused livestock has a consequence | Herds may carry no `housingId`; `housingOccupancy` counts only assigned herds; pasture herds are legitimate | source-verified | By design, no forced housing for pasture herds |
| Stored machine still usable when drawn | `draw_machine_from_layup` / `unlay_machine` clear the `machineLaidUpForYear` gate used by harvest/haul dispatch | source-verified + committed-artifact (BMS-05) | Passes |
| No double-counting of stored machinery | machines live only in `state.machinery.machines`; `layUpStructureId` is a pointer, not an inventory clone | source-verified | Passes |
| A structure cannot be sold while a herd depends on it | `structureInUse` checks `state.livestock.some(herd => herd.housingId === structureId)` (`structures.ts:130-139`) | source-verified + in-process source evaluation | **Fails for the real flow** — F-BMS-01 |

## F-BMS-01 detail (High)

`move_herd` assigns `herd.housingId` to a `HousingState` id (`HSG-…`), not to a structure id. `HousingState` (`src/farmbench/engine/housing.ts:79`) has no `structureId`. Therefore:

1. `create_housing { housingId: 'HSG-BARN', kind: 'confinement' }` → 100-head capacity derived from the barn floor.
2. `move_herd { herdId, housingId: 'HSG-BARN' }` → OK, 60 head housed.
3. `sell_structure { structureId: 'barn' }` → **OK**, 2 410 000c proceeds (verified in-process).

After the sale the herd is still housed by the pen, the pen still has 100-head capacity, `assertStateInvariants` passes (there is no housing↔barn invariant — `assertStructureReferences` explicitly leaves `herd.housingId` "to the housing invariants", and there are none), and no rebuilt barn is required. The "structure is housing a herd" guard is only reachable when a caller hand-writes `housingId: 'barn'` (the shape used in `tests/unit/entity-readiness/equipment-barn-and-machine-shed.test.ts` BMS-08). A second hole follows: `create_housing`/`move_herd` derive the cap from the barn **only if the barn exists**, so once the barn is sold the cap is recomputed without a barn and no 20-head loss applies.

## Status

- Evidence class: `source-verified` + in-process source evaluation + committed-artifact
- Runtime probe: not performed
- Outcome: **not fully functional** — sale/occupancy interaction fails (F-BMS-01)
