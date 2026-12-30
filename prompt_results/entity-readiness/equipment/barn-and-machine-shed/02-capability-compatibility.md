# 2. Capability and compatibility.

## Scope

The barn provides animal housing capacity; the machine shed provides covered equipment storage. Verify the barn's capacity gates livestock stocking and that `FAILED_BARN_CAPACITY_LOSS_HEAD = 20` is a live consequence when it fails, not a dormant constant. Check that the machine shed accepts implements for lay-up and that a machine stored under cover weathers differently from one left outside.

## Evidence matrix

| Claim | Source | Evidence class | Result |
|---|---|---|---|
| Barn floor area gates caller-created housing | `src/farmbench/tools/registry/housing.ts#invokeCreateHousing` (line 310-325): `sqFtCapacity = floor(barn.capacity / HOUSING_SQ_FT_PER_HEAD)`, `HOUSING_SQ_FT_PER_HEAD = 20` → 100 head | source-verified + in-process source evaluation | Passes; 2 000 sq_ft caps at 100 head regardless of the caller's `capacityHead` |
| Catalog facility design owns capacity | `create_housing`: `facility?.design_head_capacity ?? caller` bypasses the barn cap for a catalog facility | source-verified | Passes (documented) |
| Failed barn refuses new housing entry | `create_housing` returns `HOUSING_FULL` with `enablingTool: 'repair_structure'` | source-verified + in-process source evaluation | Passes; observed `capacityHead: 0` on a failed barn |
| 20-head loss applied at move time | `invokeMoveHerd` (housing.ts:464-478) computes `failedBarns = max(failedInfrastructureCount('barn'), barnCapacityLossHead(state))` and shrinks `capacityHead` by `failedBarns * FAILED_BARN_CAPACITY_LOSS_HEAD` | source-verified + in-process source evaluation | Passes; a 100-head pen became 80 and an 85-head move returned `HOUSING_FULL` with `failedBarns: 1` |
| One barn is not double-charged | `barnCapacityLossHead` (`infrastructure-assets.ts:1352`) uses `Math.max` against registered `barn` infrastructure assets | source-verified | Passes |
| Shed accepts implements for lay-up | `src/farmbench/tools/registry/machinery-logistics.ts#coveredShedForLayUp` (line 1497) requires `structure.id === 'machine_shed'` and `capacityUnit === 'sq_ft'`, `SHED_SQ_FT_PER_IMPLEMENT = 200` | source-verified + in-process source evaluation | Passes; 3 000 sq_ft = 15 implements; `lay_up_machine` with `structureId: 'barn'` returns `NO_COVERED_STORAGE` |
| Covered machine weathers differently from an uncovered one | `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` skips `layUpCoverActive(...)`; `src/farmbench/engine/infrastructure-assets.ts#machineStormSheltered` spares laid-up machines from storm damage | source-verified | Passes (both call sites read persisted `laidUp` + a live shed) |
| Non-existent implement cannot be stored | `lay_up_machine` checks `context.catalog.equipment.machines` for the machine's `equipmentId` (`UNKNOWN_IMPLEMENT`) | source-verified | Passes |
| Structure roles observable | `get_structure_status` (`infrastructure.ts:503`), `observation.infrastructure.structures` (`observe-views.ts:3661`), `observation.storage.structures` (`observe-views-slices.ts:251`) | source-verified | Passes; condition, stormDamagePct, floodProtected, enablingTool published |

## End-to-end trace

- **Exposed**: `create_housing`, `move_herd`, `lay_up_machine`, `get_structure_status` are single registrations with closed schemas (but `create_housing`'s provider schema omits `kind`, F-BMS-04).
- **Reachable**: barn cap is read from `state.structures` in the handler; no caller-forged figure is trusted. `move_herd` accepts `herdId`, `housingId`, optional `paddockId`.
- **Executed**: `create_housing` → validates kind → caps capacity → validates via `validateHousingState`; `move_herd` → `checkHousingCapacity` → writes `herd.housingId`.
- **Effective**: `herd.housingId` drives `housingOccupancy`; `shelterKind: 'barn'` is written for confinement/freestall housing (`src/farmbench/engine/housing.ts#herdHousingSeams`), so the housing choice changes ration/wind/fox seams.
- **Observable**: `HOUSING_FULL` payload carries `capacityHead`, `nominalCapacityHead`, `failedBarns`, `assignedHead`, `requestedHead`.
- **Settled**: no ledger movement for housing or lay-up capacities; lay-up posts 8 500c once.
- **Repeatable**: capacity loss is recomputed from persisted structure condition each move.

## Gaps

- The barn↔housing link is **implicit**: `HousingState` has no `structureId`, so a pen keeps the capacity it was granted at create time even after the barn is sold or repaired. See [09-interaction.md](09-interaction.md) and F-BMS-01.
- A failed barn reduces capacity only at `create_housing` / `move_herd`; an already-housed herd is not evicted (deliberate — the gate reports the reduced figure rather than mutating livestock).

## Status

- Evidence class: `source-verified` + in-process source evaluation
- Runtime probe: not performed
- Outcome: **functional** for capability and compatibility; one discoverability defect on `create_housing`

