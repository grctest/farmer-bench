# Stage 2 — Eligibility (`eco-biodiversity`)

**Bottom line: PASS (source-verified).**

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | PASS | `ecosystemPracticeEligible` (`ecosystem-markets.ts:89-100`) compares `program.practice === 'habitat_strip'` and `eligible_crop_ids.includes(cropId)`. |
| Reachable | PASS | Called from `ecosystemEnrollmentRecord` (`:137`) and through `ecosystemFieldPracticeEligible` in verification (`:356-370`). |
| Executed | PASS | Nutrient-management or cover-crop labels aimed at this program fail; the eligible crop set is exactly corn/soybean/pumpkin/alfalfa. |
| Effective | PASS | Rejection stops before the fee ledger post (`programs.ts:810-821,849-879`). |
| Observable | PASS | Reasons echoed in `VALIDATION_ERROR` / `REJECTED` payloads. |
| Settled | N/A | — |
| Repeatable | NOT PROBED | — |

**Verified-correct boundary.** Field-level checks (existing field, `acres <= field.acres`, filed operations) come from `ecosystemFieldPracticeEligible` (`ecosystem-markets.ts:211-244`) and are distinct from the catalog practice gate. The evidence-specific gap is EB-03 (stage 4), not an eligibility defect.

Runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **eligibility**, the current source is fully functional at the source-wiring level: `engine/ecosystem-markets.ts#verifyEcosystemCreditsFromState/#ecosystemEvidenceValid/#ecosystemCreditsNavCents`, `engine/certifications.ts#certificationLowDriftTicketRecorded`, `tools/registry/advanced-systems.ts`, `engine/scoring.ts#computeNav`. The entity-level caveat (EB-01 (No acre-year stacking gate for ecosystem credits) EB-02 (No one-enrollment-per-field/season dedupe) EB-03 (`remote_sensing` is an uncertainty default, not an evidence source) EB-05 (Season term keeps catalog 5-year permanence)) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.
