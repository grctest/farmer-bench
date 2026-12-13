# Stage 2 - Work enabled and compatibility

**Verdict: Fully functional** (source-verified).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Capabilities `irrigate_run`, `winterise_irrigation` | catalog row; `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` | source-verified |
| Bound machine's own catalog row must carry the operation; a tractor cannot irrigate | `src/farmbench/engine/scheduler/machine-capability.ts` (irrigation capability block) | source-verified |
| Pivot installed on field A cannot work field B | `machine-capability.ts` (`installedFieldId !== order.fieldId` -> `WRONG_FIELD`, enabling `configure_machine`) | source-verified |
| Configure records the installed field | `src/farmbench/tools/registry/machinery-configure.ts` (`installedFieldId` validated against state fields and stamped) | source-verified |
| `irrigate_run` completion changes zone water balance | `src/farmbench/engine/crop-zone-commit.ts` (`case 'irrigate_run'`: `waterMm`, `saturation` on `zoneSoils`) | source-verified |
| Irrigation order names the field and is gated by water right/well capacity | `src/farmbench/tools/registry/field-work.ts` (`irrigate_field`); `field-work-irrigation-gates.ts#assertIrrigationOrderGates`; `src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility` | source-verified |

## Notes

- `installedFieldId` is state-derived from `configure_machine` and validated against existing field IDs (`src/farmbench/engine/state/invariants.ts`), so a caller cannot forge a target.
- Moving the pivot to another field requires an explicit reinstall (configure), as the prompt requires.
