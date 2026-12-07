# Stage 4 - Field blocking and work gating

Verdict: **fully functional** for blocking; gate scoping inconsistency noted.

## Evidence matrix

| Element | Surface / symbol | Evidence | Result |
| --- | --- | --- | --- |
| Predicate | `infrastructureBlocksField` filters `failed===true` AND `DRAINAGE_ASSET_KINDS` AND (field match or unscoped) - infrastructure-assets.ts:1216-1226 | source-verified | pass |
| Kind membership | `field_entrance` in `DRAINAGE_ASSET_KINDS` - infrastructure-service.ts:180-185 | source-verified | pass |
| Structured gate | `infrastructureFieldGate` names ids, kinds, scope, enablingTool - infrastructure-service.ts:319-344 | source-verified | pass |
| Scheduler block | active/queued/resume paths - scheduler/index.ts:890-914,1157,1627,1707 | source-verified | pass |
| Specific rejection | `FIELD_BLOCKED_BY_FIELD_ENTRANCE` code and reason naming assets - infrastructure-service.ts:333; scheduler/index.ts:899-914 | source-verified | pass |
| Clears on repair | predicate reads `failed` which repair sets false - infrastructure-assets.ts:976-979 | source-verified | pass |
| Housing consumer | `validatePastureAssignment` -> `failedInfrastructureKinds` - housing.ts:498-530 | source-verified | partial |
| Irrigation consumer | `assertIrrigationOrderGates` - field-work-irrigation-gates.ts:46-65 | source-verified | pass |

## Trace

A failed field entrance either scoped to field F or unscoped blocks every work-order
dispatch and resume for F, and the pause carries a specific code with the failed
asset ids/kinds plus `repair_infrastructure_asset`. Pasture assignment and
irrigation booking consult the same failure state. Because the predicate is
derived from the persisted `failed` flag, repairing the asset reopens the field
with no extra bookkeeping.

## Notes

- `failedInfrastructureKinds` (used by the housing/pasture gate) does **not**
  restrict to access/drainage kinds, unlike `infrastructureBlocksField`. An
  unrelated failed `grain_bin`/`silo` (both are unscoped opening assets) blocks
  pasture on every field, and the housing gate returns enabling tool
  `repair_infrastructure` (not a registered tool name). See F-FIELD-ENTRANCE-4.
