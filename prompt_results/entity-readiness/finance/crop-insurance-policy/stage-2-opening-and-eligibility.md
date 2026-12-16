# Stage 2 — Opening and eligibility (crop insurance)

Verdict: **Fully functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Catalog crop only | `enroll_insurance` rejects unknown crops with `UNSUPPORTED_CROP` and lists allowed ids | Pass |
| Coverage levels | Only 65/75/80/85 accepted (`VALIDATION_ERROR` otherwise) | Pass |
| Deadline gate | Enrollment refused after `salesClosingDay` (74) with `DEADLINE_PASSED` | Pass |
| Unique policy id | `policyId` or `POL-<n>`; existing id → `ALREADY_FILED` | Pass |
| APH from history | `harvestYieldsBefore` ≥ 4 years → `aphYieldFromHistory`, else calibrated profile APH | Pass |
| No cash posted at enrollment | Premium is billed later on `premiumDueDay`; enrollment only appends the policy | Pass (by design) |

Trace: `src/farmbench/tools/registry/insurance.ts#enroll_insurance` → `src/farmbench/engine/insurance-engine.ts#createInsurancePolicy` → `state.insurance.policies`. No finding.
