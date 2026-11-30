# Stage 2 — Eligibility (`eco-water-quality`)

**Bottom line: PASS (source-verified).**

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | PASS | `ecosystemPracticeEligible` (`ecosystem-markets.ts:89-100`) is a pure predicate with the catalog program as authority. |
| Reachable | PASS | Called from `ecosystemEnrollmentRecord` (`:137`) and `verifyEcosystemCreditsFromState` via `ecosystemFieldPracticeEligible` (`:356-370`). |
| Executed | PASS | Requires `program.practice === practice` and `eligible_crop_ids.includes(cropId)`; covers corn, soybean, winter_wheat, oats. |
| Effective | PASS | A cover-crop or habitat-strip label aimed at this program fails; the mismatch surfaces as `VALIDATION_ERROR` from the enrollment handlers or as `REJECTED` from verification. |
| Observable | PASS | Reasons are echoed in enrollment response (`VALIDATION_ERROR.message`) and verification `reasons`. |
| Settled | N/A | — |
| Repeatable | NOT PROBED | — |

**Verified-correct boundary.** `ecosystemFieldPracticeEligible` (`ecosystem-markets.ts:211-244`) additionally checks a real field, `acres <= field.acres`, and filed operations-log actions. Its `requiredActionsForPractice` (`:203-208`) returns a generic `plant` action for `nutrient_management`; the missing soil-test-specific authority is EW-03 (stage 4), not an eligibility defect.

Runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **eligibility**, the current source is fully functional at the source-wiring level: `engine/ecosystem-markets.ts#verifyEcosystemCreditsFromState/#ecosystemEvidenceValid/#ecosystemCreditsNavCents`, `engine/certifications.ts#certificationHabitatWorkRecorded`, `tools/registry/advanced-systems.ts`, `engine/scoring.ts#computeNav`. The entity-level caveat (EW-01 (No acre-year stacking gate for ecosystem credits) EW-02 (No one-enrollment-per-field/season dedupe) EW-03 (`soil_test` measurement is not backed by a soil-test record) EW-04 (Season term keeps catalog 3-year permanence)) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.
