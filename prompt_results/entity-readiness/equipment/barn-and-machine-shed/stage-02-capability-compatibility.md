# Stage 2 - Capability and compatibility

Verdict: **Fully functional** (source-verified; BS-03 covers the ongoing-consequence gap).

## Claim under test

The barn provides animal housing capacity; the machine shed provides covered equipment storage. The barn's capacity gates stocking and `FAILED_BARN_CAPACITY_LOSS_HEAD = 20` is a live consequence. The shed accepts implements for lay-up and a machine under cover weathers differently from one outside. A caller cannot house more head than the barn holds or store a nonexistent implement; each structure's role is observable.

## Trace

| Claim | Evidence | Class |
|---|---|---|
| Barn housing capacity | `create_housing` (`src/farmbench/tools/registry/housing.ts` 262-380) caps caller-supplied housing at `barn.capacity / HOUSING_SQ_FT_PER_HEAD` and refuses a failed barn with `HOUSING_FULL` + `repair_structure` (313-337) | source-verified |
| 20-head loss | `FAILED_BARN_CAPACITY_LOSS_HEAD` 20 (`infrastructure-assets.ts` 1163); `barnCapacityLossHead` 1174-1180 read by `move_herd` (`housing.ts` 474-480) and the housing gate `HOUSING_FULL` | source-verified |
| Overstock refusal | `checkHousingCapacity` (`housing.ts` 685) refuses `assigned + incoming > capacityHead` | source-verified |
| Shed accepts implements | `lay_up_machine` (`machinery-logistics.ts` 1567+) requires a covered shed with `SHED_SQ_FT_PER_IMPLEMENT` free space, records `layUpStructureId`, and refuses `NO_COVERED_STORAGE`/`SHED_FAILED`/`SHED_FULL`/`MACHINE_BUSY`/`INSUFFICIENT_FUNDS` | source-verified |
| Sheltered vs outside | `machineStormSheltered` (`infrastructure-assets.ts` 1458-1474) and `layUpCoverActive` (`machinery-system.ts` 2442+) spare a laid-up machine in a standing shed from storm and cold; an outside machine takes both | source-verified |
| Implement exists | `lay_up_machine` looks up `state.machinery.machines`; unknown id -> `UNKNOWN_MACHINE` | source-verified |
| Observable | `get_machinery_status` publishes lay-up/shed; housing status and structure status tools publish capacity/condition | source-verified |

## Notes

- The opening scenario has no `housings` entry; a barn housing record is created by `create_housing`, which is where the 20-head loss and the square-foot cap apply.
- BS-03: once a herd is already housed, a later barn failure is not re-evaluated until the next move.
