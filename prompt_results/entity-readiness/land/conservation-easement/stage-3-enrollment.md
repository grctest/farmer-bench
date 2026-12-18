# Stage 3 — Enrollment (conservation easement)

Verdict: **Fully functional** (with a Low schema caveat) [source-verified].

`enrollLandEnterprise` (`land-enterprises.ts:198-331`) binds one parcel to one enterprise with a unique id `LAND-${kind}-${yearIndex}-${sequence}` (`:238-240`); `nextLandEnrollmentSequence` (`:13-26`) derives the sequence from the highest persisted suffix and a `land_enrollment_seq` counter. It writes exactly one enrollment in `extendedSystems.landEnterprises.enrollments` via `withLandEnterpriseCycles` (`:321-327`) and one notice (`:310-320`).

Guards (`:205-232`): unknown product, unknown field, invalid acres (`finite`, `0 < acres <= field.acres`), record cap (12, from `foundation-seams.ts#maxLandEnrollments`), active duplicate on the field, **and** a completed-cycle replay guard against `LandEnterpriseCycle` rows for the same field and crop year (`:223-226`). The latter is the fix that closes the prior CE-01 mint. A second enrollment on the same acres in the same year therefore fails with `PRECONDITION_FAILED` (the tool returns `data: { fieldId, kind }`) — a specific refusal rather than a silent no-op. A second field in the same year still enrolls normally.

The duplicate code is generic `PRECONDITION_FAILED` rather than a bespoke `ALREADY_ENROLLED`; it is still a domain refusal with field/kind context and is acceptable (recorded, not a separate finding).

## Complete trace

| Stage gate | Public tool | Handler | Mutation | Night caller | Observation | Ledger effect | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|
| Executed | `enroll_land_enterprise` (order 158, phase M/A/E) | `registry/land-enterprises.ts:29-61` → `enrollLandEnterprise` | one `LandEnrollment` + notice; `programsState.funds.land_enrollment_seq` | `sweepExpiredLandEnterprises` called at enrolment start (`:207`); `advanceLandEnterpriseNight` owns duty sweep | status view `enrollments`, `validKinds`, `bands`, `clawbackPreviews`, `alerts` | one `land-payment:<id>` posting (Stage 4) | `land-enterprises.ts#enrollLandEnterprise:198-331`, `#nextLandEnrollmentSequence:13-26`, `#LandEnterpriseCycle:141-148` | source-verified |
| Reachable/window | same | `isLandEnterpriseId(kind)` (`:33-43` of tool) | no mutation on unknown kind | none | `validKinds` on `UNKNOWN_PRODUCT` | none | `land-enterprises.ts#isLandEnterpriseId:112-114`; `publishedLandEnterpriseBands` | source-verified |
| Observable/recoverable | same | duplicate/cycle guard returns `PRECONDITION_FAILED` | none on refusal | none | `enablingTool: 'terminate_land_enterprise'` on planting refusal (not on duplicate) | none | `land-enterprises.ts:218-232`; `registry-work-order-planting.ts:678-688` | source-verified |

## Evidence matrix

| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Unique id from persisted suffix/counter | `land-enterprises.ts:13-26,238-240` | source-verified | pass |
| One state-bound enrollment record per call | `land-enterprises.ts:321-327` | source-verified | pass |
| Acre bounds, record cap, active-duplicate and completed-cycle guards | `land-enterprises.ts:205-232`; `foundation-seams.ts:13` | source-verified | pass |
| Same-field/same-year re-enrollment rejected (prior CE-01 fixed) | `land-enterprises.ts:218-229,395-402,466-470` | source-verified | pass |
| Schema declares `fieldId`/`field_id`, `acres`, `kind` via fallback key list but no `required` group | `tools/registry.ts:738-745,861-879`; `input-schema-fallbacks.json` | source-verified | **CE-07 (Low)** |
| Dated reference manifest lists unrelated keys and no `required` | `docs/reference/tools/operations-9.json:746-821` | committed-artifact | dated only |

## Resolved since prior audit

- The prior report treated enrollment as part of CE-01's exploit (re-enroll after terminate). Current `land-enterprises.ts` persists a `LandEnterpriseCycle` on termination and refuses a same-field/same-year re-enrollment (`enrollLandEnterprise:223-226`). Resolved [source-verified].
