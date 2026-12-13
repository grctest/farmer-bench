# Stage 5 - Missing-section report

Question: does `missingEvidenceSections` return the specific gate ids that failed?

## What works

`missingEvidenceSections` (`src/farmbench/validity/evidence.ts:386-393`) runs `validityReleaseReport` and maps every non-passing result to its gate id, so it returns e.g. `['V1','V4','V8']` rather than a boolean. It is used in the collection output's `missing` array (`scripts/validity-gates.ts:679`), and published through `src/farmbench/public/ops-validity.ts:36-38`.

## What is broken

The array is informational in the collection artifact: the blocking decision is `publishable` (`scripts/validity-gates.ts:665-667`), not `missing`. They agree today because both derive from the same report, but a consumer reading only `missing` would see failed gates even when an extra gate (e.g. V12) fails conditionally while `publishable` is otherwise false anyway. No divergence was found, so this is a layering note rather than a defect.

## Fix

None required.

Runtime: not re-probed.
