# Stage 2 - Evidence

Verdict: **fully functional** (source-verified for the filing path).

`claimDocumentsFiledForCrop` reads filed program documents; the filing tool
refuses `MISSING_DOCUMENT` when they are absent, and the state invariant
rejects a paid policy without a covered claim.

## Evidence matrix

| Item | Value |
| --- | --- |
| Public tool | `report_crop_loss` (`src/farmbench/tools/registry/insurance.ts:334`) |
| Handler call | `claimDocumentsFiledForCrop(state, yearIndex, crop)` `insurance.ts:507-511` |
| Engine authority | `src/farmbench/engine/insurance-engine.ts:780` |
| Evidence source | `state.programsState.applications`: current-year acreage report (`filedAcreageFor`) plus a `proof_of_loss` document naming the crop |
| Rejection | `MISSING_DOCUMENT` with enabling reason `insurance.ts:512-523` |
| Night re-check | `insurance-night.ts:314` passes the derived boolean into readiness |
| Invariant | `src/farmbench/engine/state/invariants-insurance.ts:116-127` rejects `settledCents > 0` without `claimDocumentsComplete` |
| Evidence class | source-verified |

## Trace

1. `claimDocumentsFiledForCrop` requires `filedAcreageFor(applications,
   yearIndex, crop) !== null` (`insurance-engine.ts:787`).
2. It then scans for a `PROGRAM_DOC_FILED_PREFIX` entry whose document includes
   both `proof_of_loss` and the crop id (`insurance-engine.ts:788-795`).
3. A hand-built flag cannot satisfy the check because the function takes no
   caller boolean; the only inputs are state, year and crop.
4. The Night settlement recomputes the same predicate instead of trusting
   `policy.claimDocumentsComplete` (`insurance-night.ts:310-315`).

Residual gap: the invariant checks the stored boolean, not the underlying
documents; it is the tool that guarantees the boolean was derived. See CIE-07.
