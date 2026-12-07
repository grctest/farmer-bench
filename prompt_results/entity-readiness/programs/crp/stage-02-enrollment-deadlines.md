# Stage 3: Acreage, deadlines and records

The enrolment/signup window, acreage-report deadline and spot tolerance should be enforced through real tools with a specific non-destructive missed-deadline path, and the 10-year-style commitment should be recorded.

## Evidence matrix

| Trace item | Value | Source symbol | Evidence |
|---|---|---|---|
| Enrolment deadline basis | day 30 (`FSA_ENROLMENT_DEADLINE_DAY`) | `engine/programs.ts:123`; `engine/calibrated-finance.ts:323` | source-verified |
| Signup window | day 259-345 (`fsaSignupOpen`) | `engine/calibrated-finance.ts:289-307` | source-verified |
| Signup helper for programs | `programSignupOpen` | `engine/programs.ts:265+` | source-verified |
| Acreage report deadline | day 137; `FSA_ACREAGE_SPOT_TOLERANCE_PCT = 5` | `engine/programs.ts:125`, `899` | source-verified |
| Payment day | October sweep from `CALIBRATED_PROGRAMS.crp.paymentMonth` or legacy `CRP_PAYMENT_DAY = 200` | `engine/finance/transfers-night.ts:289-291`, `324`; `engine/calibrated-finance.ts:395` | source-verified |
| Contract length (published) | `minContractYears 10`, `maxContractYears 15` | `engine/calibrated-finance.ts:363-364`; `tools/registry/observe.ts:1391-1394` | source-verified |
| Contract length (recorded) | none - application key is `crp:<parcelId>` with no term/end | `tools/registry/leases.ts:2029`, `2057-2063` | source-verified |
| Signup gate at enrolment | not called by `enroll_crp` | `tools/registry/leases.ts:1967-2097` | source-verified |
| Signup gate helper | `crpEnrollmentGateCode` -> `SIGNUP_WINDOW_CLOSED` | `engine/programs.ts:698-728` | source-verified |
| Gate parameter use | `enroll_crp` calls `crpEnrollmentEffects` without `gates` | `tools/registry/leases.ts:2089-2094` | source-verified |
| Timely report requirement | `MISSING_ACREAGE_REPORT` with enabling tool | `tools/registry/leases.ts:2006-2027` | source-verified |

## Trace
Enrolment is gated on a timely acreage report but **not** on the CRP signup window: `enroll_crp` never calls `fsaSignupOpen`/`programSignupOpen`, and the `SIGNUP_WINDOW_CLOSED` branch in `crpEnrollmentGateCode` is unreachable because the handler never passes a `gates` object. The published 10-15 year contract length is shown by `get_programs` (`observe.ts:1391-1394`) but never persisted per enrolment, so there is no end date, no expiry and no "expired attempt" behaviour; a parcel stays enrolled until `unenroll_crp` or a Night breach. The acreage deadline and the 5% spot tolerance are shared with the FSA machinery, not independently enforced for CRP.

## Gate classification
- Reachable/Executed: **pass** for the acreage prerequisite.
- Effective: **partial** - the signup window and the multi-year term are documented but not represented in state.
- Observable: **partial** - `get_programs` publishes the term and payment day, but the enrolment record carries none of it.
