# Stage 1 — Policy authority

Verifies APH, coverage and premium come from persisted policy state and the catalog.

| Claim | Evidence | Class |
|---|---|---|
| Policy enrollment tool | `tools/registry/insurance.ts#insuranceToolEntries` `enroll_insurance` derives terms from state/catalog (`lat.md/information-programs.md#Insurance`) | source-verified, committed-artifact |
| Guarantee from APH × coverage × price | `engine/insurance-engine.ts:220-225` `Math.round(policy.aph * policy.coverageLevel * policy.projectedPriceCents)` | source-verified |
| APH from history | `aphYieldFromHistory:261-299` averages 4–10 years with replacement yield, rejects invalid yields | source-verified |
| Premium/subsidy | `insuranceSubsidyCents:302` from gross premium and published subsidy share | source-verified |
| No caller price | `indemnityCents` inputs at `insurance-night.ts:233-238` come from the policy and engine price, not the claim request | source-verified |

**Trace:** `enroll_insurance` → `InsurancePolicy` (APH, coverage, projectedPrice) → day-365 guarantee → `indemnityCents`.
**Verdict:** PASS.
