# Stage 2 — Enrollment

Question: can the agent enroll land, and does it mutate state?

## What works

- **source-verified** `enroll_ecosystem_market` (`advanced-systems.ts:1995`) builds an `EcosystemEnrollmentInput` from catalog programme, field, crop, practice and acres and persists a record on the `ecosystemMarkets` seam; duplicate field-year and stacking conflicts are refused by `ecosystemEnrollmentDuplicate`/`ecosystemStackingConflict`.
- **source-verified** `src/farmbench/engine/land-enterprises.ts#enrollLandEnterprise` is a *different* enterprise (conservation easement or hunting lease) with an annual payment, clawback on early exit and `enterpriseUse` removed from crop development; it is also a real state change.
- **source-verified** the one-season short contract (`ecosystemShortTermProgram`, `ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS`) makes settlement reachable inside 365 days.

## Gaps

- The prompt's stage names `enrollLandEnterprise` as the credit enrollment authority, but that helper enrolls land enterprises (easements/leases), not ecosystem credits; an agent following the prompt would enroll the wrong program. This is an integration/label confusion, not a missing mutation.
- Eligibility requires the program's exact practice and crop id, but the tool does not preview which fields qualify before calling.

## Fix

- Rename the stage's authority in the audit docs and add a read-only `eligibleFields` preview to `get_ecosystem_markets` from `ecosystemPracticeEligible`.
