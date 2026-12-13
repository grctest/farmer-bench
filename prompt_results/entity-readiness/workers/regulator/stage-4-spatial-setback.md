# Stage 4 - Spatial and setback interaction

Question: does `recordViolationReputation` (-12 severe, -4 otherwise) follow a compliance breach, and does the regulator interaction use the neighbour's `distance_km`, `bearing`, `sensitive_crop` or `water_body` flags where the documented seam requires them?

## Verdict

Fully functional for the breach-to-standing path. Spatial geometry is consumed by the *neighbour/community and spray-label* seams that create violations, not by the regulator reputation writer itself; that division is consistent with the documented design (regulator standing is a reputation scalar, not a spatial entity).

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Violation hit magnitudes | `reputation.ts#recordViolationReputation` (lines 289-312): `hit = severe ? 12 : 4`, key `COUNTERPARTY.regulator` | source-verified | Pass |
| Hit follows a late filing | `compliance.ts#sweepComplianceFilings` lines 438-442 (`recordViolationReputation(next, requirement.id, penalty >= cap)`) | source-verified | Pass |
| Hit follows a filing audit finding | `compliance.ts#auditComplianceFilings` line 558 (`recordViolationReputation(next, 'application_records', true)`) | source-verified | Pass |
| Hit follows a caught inspection | `compliance-night.ts#inspectionLotteryNight` lines 110-112 (`recordViolationReputation(next, 'inspection', caught > 1)`) | source-verified | Pass |
| One hit per kind per day | `reputation.ts#adjustReputation` lines 221-236 consults `violationMarks` keyed by kind and absolute day | source-verified | Pass (see REG-03/REG-07) |
| Breach sources are persisted violations | `compliance.ts#recordViolation` lines 1066-1100 (id `VIOL-<year>-<day>-<n>`, `inspected: false`) | source-verified | Pass |
| Spatial flags feed the neighbour complaint seam | `community.ts#driftComplaintRisk` (line 789) uses sensitivity and distance; `community.ts#nearestSensitiveNeighbour` (line 945); `community.ts#recordDriftComplaint` (line 873) | source-verified | Pass (separate counterparty) |
| Spatial flags feed spray label gates | `application-constraints.ts#checkApplicationLabel` (buffer/setback from persisted distance); `tools/work-order-label-checks.ts#applySprayLabelChecks` records label violations | source-verified | Pass |
| Regulator writer receives geometry | `recordViolationReputation(state, violationKind, severe, clock)` - no distance/bearing parameter | source-verified | By design: regulator standing is non-spatial |

## Trace

A breach is first recorded as a `ComplianceViolation` by the offending handler (`recordViolation`), with an optional `fieldId`/`herdId` and a day/year stamp. Nothing in `recordViolation` moves standing; the consequence is deferred to one of three writers: the Night filing sweep (late/missing filings), the annual filing audit (drifted nitrogen snapshot), or the Night inspection lottery (caught violations). Each calls `recordViolationReputation`, which routes the negative delta through `adjustReputation` on the `regulator` key with reason `violation: <kind>` and then persists a `violationMarks[kind] = { day, hit }` stamp.

Spatial truth enters *upstream* of that path. Drift and buffer geometry are priced against the nearest sensitive neighbour's distance/bearing/flags by `driftComplaintRisk`/`nearestSensitiveNeighbour` for neighbour standing, and by the spray label gate for label violations. The regulator itself is not a spatial entity (it is a reputation counterparty with no parcel, distance or bearing), so the absence of geometry in `recordViolationReputation` is the documented seam working, not a missing input.

## Findings

- **REG-03 (Low)** - MMP late-update path bypasses `recordViolationReputation` and writes `adjustReputation` directly. See [findings-and-fixes.md](./findings-and-fixes.md#reg-03).
- **REG-07 (Low)** - `violationMarks` is persisted but undeclared and unvalidated. See [findings-and-fixes.md](./findings-and-fixes.md#reg-07).
