# 6. Wear, service and breakdown.

## Scope

Both structures age. Verify condition decays from use and weather, that `applyMachineWear` applies to machinery in use while a stored machine's condition is governed by its shelter, and that a structure reaching failure changes the services it provides. Check that `breakdownHazard` and `machineGrounded` still operate for equipment drawn out of a failed shed.

## Evidence matrix

| Claim | Source | Evidence class | Result |
|---|---|---|---|
| Structures age on a live Night path | `src/farmbench/engine/finance/structure-wear-night.ts#structuresWearNight` (0.5 points on `clock.day % 30 === 0`), called from `src/farmbench/engine/finance-system.ts:159` | source-verified + committed-artifact (BMS-12) | Passes; ~6 points per 365-day year; resale re-priced via `applyStructureConditionWrite` |
| Machinery in use wears | `src/farmbench/engine/machinery.ts#applyMachineWear` (line 252) consumed by the machinery Night pass; `applyMachineOdometer` runs unconditionally every phase (`machinery-system.ts:723`) | source-verified | Passes |
| Stored machine is governed by its shelter | `layUpCoverActive` (`machinery-system.ts:2565`) re-reads the shed from `state.structures` and requires `condition > STRUCTURE_FAILED_CONDITION_PCT`; `applyMachineColdExposure` skips covered machines | source-verified | Passes for the `fuelTankL` / `winterExposureEligible` subset |
| Failed structure changes its services | `structureProvidesService` (`infrastructure-assets.ts:1365`, threshold `STRUCTURE_FAILED_CONDITION_PCT = 20` in `infrastructure-service.ts:27`) gates housing creation, housing moves (20-head loss), lay-up (`SHED_FAILED`), machine storm shelter and cold cover | source-verified | Passes |
| Equipment drawn from a failed shed keeps wear/breakdown rules | `breakdownHazard` (`machinery.ts:288`) and `machineGrounded` (`machinery.ts:767`) are independent of structure state; `draw_machine_from_layup` clears only lay-up stamps | source-verified + committed-artifact (BMS-05) | Passes |
| Service actions reachable with cost and time | `repair_machine` (dealer/yard, `readyTick`), `repair_structure` (see stage 7), `repair_infrastructure_asset` | source-verified | Passes |
| Failed structure observable with a specific code | `STRUCTURE_STORM_DAMAGE` / `FLOOD_ASSET_DAMAGE` notices, `get_structure_status.enablingTool`, infra watch `serviceState: 'blocked'` | source-verified | Passes |
| Storm damage on machines respects cover | `machineStormSheltered` (`infrastructure-assets.ts:1638`) requires `laidUp === true`, a current cover year, and the shed still > 20 | source-verified | Passes; a bare `laidUp` with no `layUpStructureId` is still spared (BS-01) |

## BS-01 (carried caveat)

`machineStormSheltered` returns `true` immediately when `machine.layUpStructureId === undefined` (legacy or caller-stamped lay-up), so a machine with a bare `laidUp` stamp and no shed reference is spared storm and cold loss without a live shed-condition check. The tool path (`lay_up_machine`) always stamps a shed id, so this is only reachable through hand-edited/legacy state. Confirmed in current source: **still open**, Low/Medium. No runtime probe.

## Status

- Evidence class: `source-verified` + committed-artifact
- Runtime probe: not performed
- Outcome: **functional**; BS-01 caveat persists

