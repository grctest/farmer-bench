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

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **evidence**, the current source is fully functional at the source-wiring level: `engine/insurance-engine.ts#indemnityCentsFromPolicy`, `engine/finance/insurance-night.ts`, `engine/events.ts#activeHazardCount/#compoundLossFactor`, `engine/credit.ts#lenderStandingTermFactor`, `engine/scoring.ts#computeNav`. The entity-level caveat (CLN-01 (Overdraft distress fee compounds nightly) SM-03 (Advertised NAV delta does not match `computeNav`)) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.
