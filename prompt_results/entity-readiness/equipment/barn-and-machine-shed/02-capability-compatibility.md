# Stage 2 — Capability and compatibility

**Verdict: Partially functional**
Seed `barn-shed-audit-2026` (recorded, not executed) · ruleset `realism_v1` · horizon 365 days · evidence class: **source-verified** unless noted.

## Claim → symbol → evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Barn provides housing capacity and gates stocking | `src/farmbench/tools/registry/housing.ts#move_herd` (lines 458–499), `src/farmbench/engine/housing.ts#checkHousingCapacity` (668–685) | source-verified | pass (move-time) |
| `FAILED_BARN_CAPACITY_LOSS_HEAD = 20` has a live caller | `src/farmbench/engine/infrastructure-assets.ts` line 1166; only live consumer `housing.ts` lines 468–477 | source-verified | pass (one caller) |
| Failed barn removes usable capacity at move time | `housing.ts` lines 472–478 (`usableHousing.capacityHead`), reported with `HOUSING_FULL` | source-verified | partial → BS-BARN-CAPACITY-MOVE-ONLY |
| Shed accepts implements for lay-up with real footprint accounting | `src/farmbench/tools/registry/machinery-logistics.ts#coveredShedForLayUp` (1489–1513) uses `SHED_SQ_FT_PER_IMPLEMENT = 200` (`infrastructure-assets.ts` 149) | source-verified | pass |
| Stored machine weathers differently from an outside one | `src/farmbench/engine/machinery-system.ts#layUpCoverActive` (2408–2419); `applyMachineStormDamage` → `machineStormSheltered` (`infrastructure-assets.ts` 1453–1469) | source-verified | partial → BS-SHELTER-CREDIT |
| Overstock / non-existent implement refused | `housing.ts` lines 479–499 `HOUSING_FULL`; `machinery-logistics.ts` lines 1598–1610 `UNKNOWN_IMPLEMENT` | source-verified | pass |
| Roles observable in status tools | `get_structure_status` (`infrastructure.ts` 481–502), `observation.infrastructure` (`observe-views.ts` 2822–2841) | source-verified | pass |

## Complete end-to-end trace

- **Public tool / action and schema.** Housing moves are exposed by `src/farmbench/tools/registry/housing.ts#housingToolEntries` (`move_herd`); lay-up by `lay_up_machine` (`machinery-logistics.ts` 1517–1538, explicit `inputSchema` with `machineId`/`machine_id`, `structureId`/`structure_id`, `daysUntilFreeze`, `fuelLitres`, `dry_run`, `additionalProperties: false`); draw-out by `draw_machine_from_layup` (`machinery-logistics.ts` 1887–1892). No caller may supply capacity, a head count above capacity, or an invented equipment id.
- **Registration and availability predicate.** All three are in `TOOL_REGISTRY` via `machineryToolEntries` (which spreads `repairToolEntries`, `layUpToolEntry`, `drawMachineFromLayupToolEntry` at `src/farmbench/tools/registry/machinery.ts` 1608, 2039, 2041) and `housingToolEntries`. They have no hidden `available` gate; they are advertised in `M/A/E` through `availableToolsForState`.
- **Handler.** `move_herd` computes `failedBarns = max(failedInfrastructureCount(state,'barn'), barnCapacityLossHead(state))`, then `usableHousing = {...housing, capacityHead: max(0, capacityHead - failedBarns * 20)}` and runs `checkHousingCapacity`; `lay_up_machine` resolves a shed via `coveredShedForLayUp`, checks `NO_COVERED_STORAGE`/`SHED_FAILED`/`SHED_FULL`/`UNKNOWN_IMPLEMENT`, then stamps `laidUp`, `layUpStructureId`, year stamps and posts the 8,500c cost.
- **Engine mutation.** `machineStormSheltered` and `layUpCoverActive` decide whether a stored machine is spared weather and cold; `applyMachineLayUp` (machinery-system 2442–2565) is the Night counterpart and always stamps `layUpStructureId` from `coveredShedForNightLayUp`.
- **Scheduler / Night caller.** `createMachinerySystem` calls the lay-up and cold-exposure passes on Night ticks (`machinery-system.ts` 671 and the night-only `applyMachineColdExposure` at 2577).
- **Persisted state and invariants.** `assertStructureReferences` (`invariants.ts` 797–807) rejects a machine whose `layUpStructureId` no longer exists; `assertHousingInvariants` (`housing.ts` 727–796) checks occupancy against the *nominal* `capacityHead`; `assertConditions` bounds machine and structure condition.
- **Observation / alert.** `get_structure_status` and `observation.infrastructure` publish shed condition and `enablingTool: repair_structure` when condition ≤ 20; `NO_COVERED_SHED`/`NO_COVERED_STORAGE` notices disclose missing cover.
- **Ledger / NAV settlement.** Lay-up posts one `repairs`/`cash` pair (8,500c); the shed's NAV is priced once through `scoring.ts#structureNavBasisCents`; no NAV is minted by drawing a machine out (condition/resale untouched, `machinery-logistics.ts` 1919–1930).
- **Evidence class.** **source-verified** throughout; constants 20/200/8,500 are **committed-artifact** engine constants.

## Notes

The barn's 20-head loss is a live gate but is applied only when a move is attempted. `FAILED_BARN_CAPACITY_LOSS_HEAD` has exactly one live caller (the `move_herd` handler); it is not consumed by a daily livestock gate, a nightly eviction, or a production derate, and no invariant rechecks effective capacity. Shelter credit is spared for a laid-up machine whose `layUpStructureId` is absent (`layUpCoverActive` 2414, `machineStormSheltered` 1460). No public tool currently creates that bare stamp, so this is a defensive gap rather than an observed exploit.
