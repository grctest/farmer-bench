# Stage 7 — Failure modes and recovery (`welfare_certified`)

**Verdict: Partially functional.**

## Evidence matrix

| Case | Source symbol / code | Class | Result |
|---|---|---|---|
| No qualifying herd | `certification.ts:143-150` → `FIELD_PRACTICE_INELIGIBLE` | source-verified | no fee |
| In-year certified claim | `certification.ts:122-142` → `CONFIRM_REQUIRED` | source-verified | no in-year premium |
| Duplicate / funds | `certification.ts:85-99,151-157` | source-verified | no second fee / pre-ledger guard |
| Lapsed record | `certifications.ts:979-1013` | source-verified | premium withheld + audit suspension/fine |
| Caller-forged premium | no caller premium arg | source-verified | engine-derived rate |
| Evidence-free record | `certification.ts:254-263` | source-verified | OK + counter bump (CER-05) |

## Complete trace

All rejection branches precede ledger writes; reinstatement helper exists (`certifications.ts:819-860`). No runtime probe.
