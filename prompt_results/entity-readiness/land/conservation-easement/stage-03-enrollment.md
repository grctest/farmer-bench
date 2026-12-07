# Stage 3: Enrollment

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Handler | `land-enterprises.ts:169-299` `enrollLandEnterprise` | source-verified |
| Bounds | `:181-183` acres finite, `>0`, `<= field.acres` else `VALIDATION_ERROR` | source-verified |
| Record cap | `:185-187` `FOUNDATION_BOUNDS.maxLandEnrollments` | source-verified |
| Duplicate guard | `:188-195` same `fieldId` with `expiresYearIndex >= year` → `PRECONDITION_FAILED` | source-verified |
| Existing-use guard | `:196-204` reads **`state.fields`** (pre-sweep) | source-verified |
| Unique id | `:209-211` `LAND-${kind}-${year}-${sequence}` (sequence from `nextLandEnrollmentSequence`) | source-verified |
| Persisted record | `:210-228` `LandEnrollment` with `acres`, `annualPaymentCents`, `duties` | source-verified |
| Tool wiring | `tools/registry/land-enterprises.ts:44-60` | source-verified |

A second enrollment on the same acres in the same year fails cleanly with
`PRECONDITION_FAILED`. One id is minted per enrollment from a sequence.

Minor defect (F-02): the existing-use guard at `:198-201` reads `state.fields`
rather than the already-computed `swept.fields`, so an enrollment that just
expired (and would be freed by the sweep) can still cause a spurious
`PRECONDITION_FAILED` on the same call.

Stage 3 verdict: **fully functional** (guard ordering is a Low issue).
