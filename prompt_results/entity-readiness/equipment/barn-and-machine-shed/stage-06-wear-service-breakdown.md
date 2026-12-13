# Stage 6 - Wear, service and breakdown

Verdict: **Partially functional** (source-verified). Finding BS-01 (Medium).

## Claim under test

Both structures age. Condition decays from use and weather; `applyMachineWear` applies to machinery in use while a stored machine's condition is governed by its shelter; a structure reaching failure changes the services it provides; `breakdownHazard`/`machineGrounded` still operate for equipment drawn from a failed shed; service actions are reachable; a failed structure is observable with a specific code.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Structure condition | Lowered by storm (`applyStructureWeatherDamage`) and flood paths; restored by repair | source-verified |
| Machine wear in use | `applyMachineWear` (`machinery.ts` 301-330) in the machinery Night pass | source-verified |
| Stored machine governed by shelter | `layUpCoverActive` (`machinery-system.ts` 2442-2460) and `machineStormSheltered` (`infrastructure-assets.ts` 1458-1474) | source-verified |
| Failure changes service | `structureProvidesService` (`infrastructure-assets.ts` 1182-1186) checked by `create_housing`; `coveredShedForLayUp` refuses a failed shed; `machineCapabilityVerdict` still applies grounding to machines | source-verified |
| Observable | Structure-damage notices, condition in status tools, `machine:laid_up`/cold alerts | source-verified |
| Service actions | `repair_structure`, `repair_infrastructure_asset`, `service_automation` | source-verified |

## BS-01 (Medium): shelter is partially rechecked; a laid-up stamp with no shed is still spared

The prior claim was "the storm path spares any laidUp stamp without rechecking shed condition". Current source **does** recheck: `machineStormSheltered` returns false when the referenced shed is missing or at/below `STRUCTURE_FAILED_CONDITION_PCT`, and `layUpCoverActive` does the same for cold. However both functions return `true` when `layUpStructureId === undefined`, so a laidUp machine with no shed reference (legacy/snapshot/injected) is treated as covered indefinitely. Invariants only reject a *known* missing shed id (`state/invariants.ts` 722-737); they do not require a shed id for a laidUp machine.

Fix: require a live, serviceable shed reference for any laid-up shelter credit (or stamp `layUpStructureId` as mandatory and reject a bare laidUp stamp), in both storm and cold paths. Positive regression: a machine laid up in a failed shed takes storm/cold damage. Negative: a machine in a standing shed takes none.

## Notes

- A failed shed does not itself ground machines; grounding is condition-based.
