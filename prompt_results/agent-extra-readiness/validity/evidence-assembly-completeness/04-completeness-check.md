# Stage 4 — Completeness check

Intent: does `validityEvidenceComplete` require both all nine sections and all passing?

## Source trace (source-verified)

`evidence.ts#validityEvidenceComplete:81-87`:
```
const report = validityReleaseReport(evidence, verifiers);
return report.publishable && report.results.length >= 9;
```
`validityReleaseReport:250-259` sets `publishable = results.every(pass)`. `evaluateValidityGates:192-243` emits 9 base gates plus V10 only when `v10` supplied. So completeness = all emitted gates pass **and** at least 9 gate results exist. A bundle with V10 present but small sample yields 10 results yet `publishable=false`, so it is correctly incomplete.

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| Requires all sections present | source-verified | `results.length >= 9` plus `missing()` for undefined sections. |
| Requires all passing | runtime-probed | partial auto evidence → false; full in-band evidence would be needed for true (not probed — no dispatcher run). |
| Live callers | source-verified (negative) | Repo grep: only its definition and the re-export at `src/farmbench/public/ops-validity.ts:14`. No `src/` logic or `scripts/` caller. |

## Verdict
The helper is semantically correct but **dead**: no release, publication or collection path calls it. An agent can call it through the public library, but `evaluatePublicationGate` (`src/farmbench/validity/publish-gate.ts:26-65`) does not.

## Fix
Call `validityEvidenceComplete(evidence, production.verifiers)` in `publish-gate.ts#evaluatePublicationGate` and in `scripts/validity-gates.ts#runCollection`, and include the boolean in the emitted JSON.
