# Stage 7 — Failure modes and recovery (`local_csa`)

**Verdict: Partially functional.**

## Evidence matrix

| Case | Source symbol / code | Class | Result |
|---|---|---|---|
| Ineligible crop | `certification.ts:143-150` → `FIELD_PRACTICE_INELIGIBLE` | source-verified | no fee |
| Wrong outlet | `market-channels.ts:433-447` → `CERTIFICATION_REQUIRED` | source-verified | exact-id check; no sale |
| Duplicate / funds | `certification.ts:85-99,151-157` | source-verified | no double fee / pre-ledger guard |
| Lapsed record | `certifications.ts:979-1013` | source-verified | premium withheld + audit suspension/fine |
| Caller-forged premium | no caller premium arg | source-verified | engine-derived rate |
| Evidence-free record | `certification.ts:254-263` | source-verified | OK + counter bump (CER-05) |

## Complete trace

All rejection branches precede ledger writes; reinstatement helper exists (`certifications.ts:819-860`). No runtime probe.
