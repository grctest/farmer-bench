# Stage 4 - Worst time to engage and gate consequences

Verdict: **Functional.** Bad conditions produce ISSUE_FOUND with reasons; nothing can be backdated.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Prior order must be complete | `registry/scheduler.ts` (`WORK_ORDER_NOT_COMPLETE`) | source-verified |
| Effect data is read from the prior order, not caller labels | handler passes `prior.effectData`; `evaluateVerificationCheck` prefers it | source-verified |
| Low condition fails | `verification.ts:298-300` | source-verified |
| Low skill fails dig/stand/feed | `:350-352`, `:422-424`, `:519-521` | source-verified |
| Wet grain fails a bin probe | `:455-462` | source-verified |
| Missing combine settings fail a loss check/bin probe | `:448-454`, `:573-579` | source-verified |
| Missing operations record is a finding | `:305-316` (`missing_record:<action>`) | source-verified |
| Outcome dates are stamped from the clock, no caller day | `recordVerificationOutcome:765-766` | source-verified |
| Duplicate same-day check returns the stored outcome | `verificationOutcomeFor`; handler `duplicate: true` | source-verified |

## Trace

`verify_field` -> prior complete order -> resources/evidence -> reasons -> downstream charge -> stored record.

## Notes

- Reasons are specific (`no_depth_set`, `pressure_out_of_range`, `NO_MOISTURE_READING`, ...).
- Repeat on later days is possible (VER-03).
