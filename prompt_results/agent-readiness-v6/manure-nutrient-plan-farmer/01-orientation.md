# Stage 1 - Orientation

Persona reads MMP applicability, applications and field nutrient state. Fixed setup: seed `42`, `realism_v1`, "standard diversified farm", 365-day horizon. Runtime **not re-probed**.

## Public surface

| Tool | Source | Domain | Phase |
| --- | --- | --- | --- |
| `get_mmp_status` | `src/farmbench/tools/registry/compliance.ts` (MMP status entry) | `compliance` | `*` |
| `get_manure_applications` | `src/farmbench/tools/registry/manure.ts` | `field_work` | `*` |
| `manage_manure action=status` | `src/farmbench/tools/registry/manure.ts:840-...` (handler `manureToolEntries`) | `field_work` | `M/A/E` |
| `get_field_status` | `src/farmbench/tools/registry/field-work-advisory.ts` / foundation | `field_work` | `*` |
| Status engine | `src/farmbench/engine/manure-management.ts#manureManagementStatus` (`216-337`) | - | - |

All are provider-visible, non-placeholder entries in `TOOL_REGISTRY` (`registry.ts:787,986`).

## Evidence matrix

| Gate | Evidence | Status | Source symbol | Class |
| --- | --- | --- | --- | --- |
| Exposed | one entry each | pass | entries above | source-verified |
| Reachable | no hidden prerequisite for status reads | pass | `availableToolsForState` (`registry.ts:955-979`) | source-verified |
| Effective | AU = greater of (CFO design capacity + registered storage AU) and live herd AU | pass | `manureManagementStatus:250-262` | source-verified |
| Effective | threshold is 500 AU, `>` comparison | pass | `MMP_ANIMAL_UNIT_THRESHOLD` (`17`), `mmpApplicable` (`152-154`) | source-verified |
| Effective | fill, fee, application and field nutrient reads agree | pass for fill/fee; application nutrient records are gross with an efficacy factor (`manure.ts:652-700`) | `manureReconciliation` (`manure-storage.ts:446-465`) | source-verified |
| Effective | cadence readout agrees with Night enforcement | **fail** - status quotes the anniversary with grace 0, the sweep enforces with 30-day grace (MF-01) | `mmpCadenceStatus` (`160-188`) vs `sweepMmpDeadlines` (`626-638`) | source-verified |
| Observable | classification, fees, arrears, filing status, permit review, cadence | pass | `283-336` | source-verified |
| Durable | reads only | pass | - | source-verified |

## Trace

1. `manureManagementStatus` gathers configured facilities (compliance seam or per-config starting facilities, plus housing facility ids), prices their contributing AU, adds registered storage AU (`manureStorageAnimalUnits`), computes live herd AU from `AU_PER_HEAD_BY_SPECIES`, and takes the greater as `effectiveAnimalUnits`.
2. It derives `mmpRequired`, the annual fee, arrears by due year, initial/annual filing state, anniversary month, application-record count, cadence status, permit-review need and simulation-only status flags.
3. `get_mmp_status` publishes that record; `manage_manure action=status` publishes storage/reconciliation; `get_manure_applications` and `get_field_status` publish application records and soil nutrient state.
4. No ledger or state write.

## Notes

- `mmpConstructionPermitRequired` is `>= 1,000 AU` while `mmpApplicable` is `> 500 AU`; both read the same `effectiveAnimalUnits`.
- `animalUnitCapacity` (design + storage) stays separate from `effectiveAnimalUnits` (max with herd) as documented; the winter rule reads the former.
