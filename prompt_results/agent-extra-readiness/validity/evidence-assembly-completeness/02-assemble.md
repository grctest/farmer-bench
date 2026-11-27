# Stage 2 — Assemble

Intent: `buildValidityEvidence` with partial input must leave absent sections absent, not defaulted.

## Source trace (source-verified)

`src/farmbench/validity/evidence.ts#buildValidityEvidence:49-78` — each key is emitted only when the corresponding input field is defined (`input.committedSeedSetHash === undefined || input.models === undefined ? {} : {v1:...}`, etc.). No fallback values. `ValidityEvidenceInput:29-45` supplies flat optional fields.

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| Absent sections omitted | runtime-probed | Inline probe `buildValidityEvidence({outcomes:[]})` → `Object.keys = ["v2"]`; all other keys absent. |
| No defaulted sections | source-verified | Every spread in `:52-77` is conditional on `=== undefined`. |
| Missing sections fail closed downstream | source-verified/runtime-probed | `evaluateValidityGates:193-243` calls `missing()` for `undefined`; probe `missingEvidenceSections` returned V1–V9 for the partial bundle. |

## Works
The assembly seam is correct: a partial input produces a partial evidence object and the gate reports each absent section as failing.

## Broken / fix
None in `buildValidityEvidence` itself. The defect is that `--collect --base` casts the base file to the wrong shape (see stage 6/F2). Fix there, not here.
