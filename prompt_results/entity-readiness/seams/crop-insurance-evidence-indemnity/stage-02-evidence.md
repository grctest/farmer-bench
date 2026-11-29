# Stage 2 — Evidence

Verifies `claimDocumentsFiledForCrop` reads filed documents and a hand-built flag cannot satisfy readiness.

| Claim | Evidence | Class |
|---|---|---|
| Filed-evidence helper exists | `engine/insurance-engine.ts#claimDocumentsFiledForCrop:649-665` requires `filedAcreageFor(applications, yearIndex, crop)` plus a `PROGRAM_DOC_FILED_PREFIX` proof-of-loss entry for the crop | source-verified |
| Public tool computes it from state | `tools/registry/insurance.ts:371-386` calls the helper and returns `MISSING_DOCUMENT` before stamping | source-verified |
| Flag is stamped from the computed value | `insurance.ts:390-397` passes `documentsComplete` into `reportCropLossNotice`, which sets `claimDocumentsComplete` (`:700,708`) | source-verified |
| Engine authority accepts caller flag | `reportCropLossNotice:668-711` accepts `input.documentsComplete === true` directly — CIE-01 | source-verified |
| Invariant mirrors the flag | `invariants-insurance.ts:98` checks `claimDocumentsComplete !== true`, not filed state — CIE-02 | source-verified |

**Trace:** filed `programsState.applications` → `claimDocumentsFiledForCrop` → tool → `policy.claimDocumentsComplete` → readiness. The helper is live in the public path but is not re-consulted by the readiness authority.
**Verdict:** PARTIAL — CIE-01/CIE-02.
