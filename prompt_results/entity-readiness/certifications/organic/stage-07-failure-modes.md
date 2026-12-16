# Stage 7 - Failure modes and recovery

| Failure | Source behaviour | Class | Verdict |
|---|---|---|---|
| Ineligibility / unreachable transition | Refused in 365 days unless explicitly confirmed | source-verified | recoverable |
| Missed audit | Suspension; reinstatement days + fee published | source-verified | recoverable |
| Lapsed record | Sale premium withheld until records complete | source-verified | recoverable |
| Ineligible crop/outlet | `certificationCoversCrop`/outlet match refuses | source-verified | recoverable |
| Caller-forged premium | Premium derived from persisted status, not caller label | source-verified | refused |
| Duplicate enrolment/payment | Application id uniqueness; premium paid once per sale | source-verified (shape) | partial |

**Verdict.** Partial.
