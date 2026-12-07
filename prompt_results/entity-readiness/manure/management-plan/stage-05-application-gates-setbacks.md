# Stage 5 - Application gates and setbacks

## Verdict: fully functional (shared)

Manure application setbacks and winter gates are the same shared authority the
MMP references; the MMP itself does not gate application. The one MMP-relevant
detail is that the winter rule uses animal-unit capacity derived from the same
authority as `get_mmp_status`.

## Evidence matrix

| Gate | Surface | MMP link | Source | Evidence |
| --- | --- | --- | --- | --- |
| Effective | `manureSetbackCheck` | none direct | `manure-application.ts:646-703` | source-verified |
| Effective | `manureWinterSpreadAssessment` | AU capacity from `manureManagementStatus` | `registry/manure.ts:324-330`; `manure-application.ts:205-281` | source-verified |
| Effective | state-issued variance only | `manureVarianceActive` | `manure-application.ts:183-193` | source-verified |

## Trace

- The registry derives `animalUnitCapacity` from `manureManagementStatus`, so
  the winter ban and the MMP share one AU authority for `apply_manure`.
- Caller-supplied `animalUnitCapacity` and `emergencyDnrVariance` are ignored and
  echoed; only state-issued variances lift the ban.
- The compost outlet uses a different AU authority (`manureStorageAnimalUnits`);
  that is recorded in the compost-windrow audit (CW-03/CW-09), not here.
