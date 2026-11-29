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
