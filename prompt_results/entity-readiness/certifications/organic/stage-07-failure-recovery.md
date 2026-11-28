# Stage 7 — Failure modes and recovery (`organic`)

**Verdict: Partially functional.** Guards are specific and non-destructive; the observation mismatch and evidence-free OK are the recovery hazards.

## Evidence matrix

| Case | Source symbol / code | Class | Result |
|---|---|---|---|
| Ineligible crop/practice | `certification.ts:143-150` → `FIELD_PRACTICE_INELIGIBLE` | source-verified | no fee posted |
| Unreachable / in-year claim | `certification.ts:122-142` → `CONFIRM_REQUIRED` | source-verified | no fee unless `confirm:true`, and then status `applying` |
| Duplicate enrolment | `certification.ts:85-99` → `ALREADY_ENROLLED` | source-verified | no second fee |
| Insufficient funds | `certification.ts:151-157` → `INSUFFICIENT_FUNDS` | source-verified | pre-ledger |
| Lapsed/missing record | `certifications.ts:979-1013` | source-verified | premium withheld + notice; audit may suspend/fine; recoverable by filing evidence |
| Caller-forged premium | no caller-supplied premium arg in resolver | source-verified | rate derived from catalog + persisted application |
| Evidence-free record | `certification.ts:254-263` | source-verified | returns OK and bumps counter (CER-05) |

## Complete trace

All rejection branches precede ledger writes. Reinstatement exists (`certifications.ts#reinstateCertification:819-860`, fee `:800-812`) for failed audits, though no public tool calls it in the audited surface. No runtime probe.
