# Stage 7 — Failure modes and recovery (`organic_transitional`)

**Verdict: Partially functional.**

## Evidence matrix

| Case | Source symbol / code | Class | Result |
|---|---|---|---|
| Ineligible crop/practice | `certification.ts:143-150` → `FIELD_PRACTICE_INELIGIBLE` | source-verified | no fee |
| Duplicate enrolment | `certification.ts:85-99` → `ALREADY_ENROLLED` | source-verified | no second fee |
| Insufficient funds | `certification.ts:151-157` → `INSUFFICIENT_FUNDS` | source-verified | pre-ledger |
| Lapsed/missing record | `certifications.ts:979-1013` | source-verified | premium withheld + notice; audit may suspend/fine |
| Caller-forged premium | no caller premium argument | source-verified | rate derived from catalog + persisted application |
| Evidence-free record | `certification.ts:254-263` | source-verified | OK + counter bump (CER-05) |

## Complete trace

All rejection branches precede ledger writes. Reinstatement helper exists (`certifications.ts:819-860`). No runtime probe.
