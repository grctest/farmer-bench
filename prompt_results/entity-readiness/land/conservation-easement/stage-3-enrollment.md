# Stage 3 — Enrollment

**Question:** does `enrollLandEnterprise` bind one parcel/field to one enterprise with a unique id, and does a second enrollment on the same acres fail cleanly?

**Stage verdict: Partial.** Enrollment executes and persists a unique, state-bound record, but duplicate/conflict rejections are not specific and carry a misleading `create_lease` hint (CE-07). Enrollment also does not refuse a field that already has a standing crop (CE-04).

## Complete trace

| Element | Current implementation | Evidence class |
|---|---|---|
| Public tool | `enroll_land_enterprise` — `kind` must pass `isLandEnterpriseId`; handler parses `fieldId/field_id`, `kind`, `acres` | source-verified (`src/farmbench/tools/registry/land-enterprises.ts:21-74`) |
| Handler call | `enrollLandEnterprise(state, fieldId, kind, numberArg(input,'acres',0), state.clock)` | source-verified (`registry/land-enterprises.ts:44-50`) |
| Engine mutation | appends one `LandEnrollment` to `extendedSystems.landEnterprises.enrollments`; writes `field.enrolledAcres`; sets `enterpriseUse` on full commitment; records a `NOTICE-…` stewardship notice; advances `programsState.funds.land_enrollment_seq` | source-verified (`src/farmbench/engine/land-enterprises.ts:223-358`) |
| Unique id | `LAND-${kind}-${yearIndex}-${sequence}`; `nextLandEnrollmentSequence` takes max of existing ids and `land_enrollment_seq` | source-verified (`land-enterprises.ts:12-26`, `:269-271`) |
| Tenure precondition | `hasActiveLandTenure`: owned parcel, or live non-terminated lease with `renewalYearIndex >= clock.yearIndex`; else `PRECONDITION_FAILED` | source-verified (`land-enterprises.ts:191-220`, `:240-243`) |
| Acre validation | rejects non-finite / `<= 0` / `> field.acres` with `VALIDATION_ERROR` | source-verified (`land-enterprises.ts:244-246`) |
| Record cap | refuses at `FOUNDATION_BOUNDS.maxLandEnrollments` (= 12) with `RECORD_CAP_EXCEEDED` | source-verified (`land-enterprises.ts:247-249`; `foundation-seams.ts:14`) |
| Duplicate guards | (a) active enrollment on same field → `PRECONDITION_FAILED`; (b) a `LandEnterpriseCycle` for same field in same year → `PRECONDITION_FAILED`; (c) `restrictsCropping && field.enterpriseUse !== undefined` → `PRECONDITION_FAILED` | source-verified (`land-enterprises.ts:250-263`) |
| Rejection payload | handler maps **every** `PRECONDITION_FAILED` to `enablingTool: 'create_lease'` | source-verified (`registry/land-enterprises.ts:62-72`) |
| Night caller | none for enrollment itself; `advanceLandEnterpriseNight` is the only Night consumer, invoked from `events.ts` | source-verified (`src/farmbench/engine/events.ts:1234`) |
| Observation | `enroll_land_enterprise` success returns `data` + `landEnterpriseStatusView(result.state)`; status tool and observation slice read the same view | source-verified (`registry/land-enterprises.ts:55-60`; `observe.ts:837`) |
| Ledger effect | one keyed posting `land-payment:${enrollment.id}` (credit `gov_payments`, debit `cash`) | source-verified (`land-enterprises.ts:288-304`) |
| Invariants | `assertLandEnterpriseState` validates id, kind, bounded acres, active duplicate fields, unique `fieldId:yearIndex` cycles | source-verified (`src/farmbench/engine/state/invariants-extra.ts:2190-2260`) |

## Gate results

| Gate | Result | Evidence |
|---|---|---|
| Executed — one state-bound record, unique id | **Pass** | `enrollLandEnterprise` writes exactly one `LandEnrollment`; sequence counter guarantees uniqueness; invariants assert it. |
| Duplicate enrollment rejects *specifically* | **Fail** | Duplicate, same-year cycle and existing `enterpriseUse` all collapse to `PRECONDITION_FAILED`; the caller cannot distinguish them. |
| Recoverable — next enabling tool disclosed | **Partial** | Planting refusal correctly points to `terminate_land_enterprise`; duplicate/conflict refusal incorrectly points to `create_lease`. |
| Standing-crop eligibility | **Fail** | No `field.cropStand` check in enrollment (CE-04). |

## Evidence matrix

| Check | Result | Class |
|---|---|---|
| Unique id `LAND-<kind>-<year>-<seq>` | Present, counter persisted | source-verified |
| Second active enrollment on same field | Rejected `PRECONDITION_FAILED` | source-verified |
| Same field-year re-enroll after terminate | Rejected by cycle guard `PRECONDITION_FAILED` | source-verified |
| Distinct rejection code for "already enrolled" | **Absent** | source-verified |
| Rejection hint for duplicate | **Wrong** — handler emits `create_lease` | source-verified |
| Standing crop refused at enrollment | **Absent** | source-verified |
| Committed test covers duplicate and same-year re-enroll | `tests/unit/engine/land-enterprises.test.ts:90-122`, `:150-188` | committed-artifact |
| Committed test covers dispatcher reachability | `tests/unit/engine/land-enterprises.test.ts:239-250` | committed-artifact |
| Dispatcher probe executed today | **No** | — |

## Findings raised

- **CE-07 (Medium)** — duplicate/conflict refusals are non-specific and mis-hinted.
- **CE-04 (High)** — enrollment accepts a field with a standing crop.

**Post-implementation note (2027-01-01):** Stage verdict is now **Pass**. `enrollLandEnterprise` returns distinct refusal codes — `DUPLICATE_ENROLLMENT`, `FIELD_ALREADY_ENROLLED`, `FIELD_CROP_IN_PROGRESS` — and `enablingToolForEnrollFailure` maps each to the tool that resolves it (`PRECONDITION_FAILED` remains the tenure case and still points at `create_lease`). Evidence: `tests/unit/engine/land-enterprises.test.ts`, `v6-conservation-lease-fixes.test.ts` (CF-03), probe stage-5 re-enroll.
