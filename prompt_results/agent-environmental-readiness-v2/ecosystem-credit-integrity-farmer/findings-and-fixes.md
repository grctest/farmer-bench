# Findings and fixes — ecosystem credit integrity

No Critical or High findings. One Medium and two Low, all source-verified.

## FB55-M1 — Verification is a traceability proxy, not measured stewardship

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/ecosystem-markets.ts:200` (`ecosystemEvidenceValid`), `:498` (`verifyEcosystemCreditsFromState`)
- Why: The "practice" is confirmed by matching operation names in the operations log against the record's practice (`entry.action === action && entry.targetId === evidence.fieldId`). A field that merely has logged a `plant`/`spray` action can satisfy a carbon or water-quality program without any measured outcome (soil carbon, nutrient load). Credits are still units × rate from acres, independent of the outcome.
- Exact fix: Require a state-derived outcome delta for each program kind (e.g. soil-test organic-matter change for carbon, edge-of-field nutrient balance for water quality, habitat acreage from certification records for biodiversity) and gate `creditsIssued` on it, not just on the log row.
- Regression scenario (positive): a carbon record on a field with no preceding soil-test delta is rejected or discounted.
- Regression scenario (negative): a record with a valid outcome delta and filed operations still verifies exactly as today.

## FB55-L1 — `enrollLandEnterprise` is a land lease, not ecosystem enrollment

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/land-enterprises.ts:169`
- Why: The prompt's "Enrollment: enrollLandEnterprise" is a land-enterprise easement/hunting-lease enrollment posting an annual payment; ecosystem credit enrollment is the separate `enroll_ecosystem_market` action (`src/farmbench/tools/registry/advanced-systems.ts:1579`). The naming invites the agent to the wrong tool.
- Exact fix: Keep both, but make the ecosystem path discoverable from the credit docs/observation (`enablingTool: 'enroll_ecosystem_market'`) and do not describe land-enterprise leases as credit enrollment.
- Regression scenario (positive): a credit-seeking agent following the observation hint reaches `enroll_ecosystem_market`.
- Regression scenario (negative): a land-enterprise lease still books its annual payment unchanged.

## FB55-L2 — One-year term can settle without permanence exposure

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/ecosystem-markets.ts:784` (`ecosystemPermanenceClawback`), `:36` (`ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS`)
- Why: Clawback returns zero unless the record carries `permanenceYears` and `yearsHeld < permanenceYears` (`:793`). The one-season short option exists so settlement is reachable in 365 days, but a record enrolled under it can be paid and expired with no permanence check.
- Exact fix: Stamp `permanenceYears` from the catalog on every verified record (even the short option) so early exit is priced, or disclose the short option as non-permanent in the record and NAV.
- Regression scenario (positive): cancelling a verified short-term record within its permanence window claws back 2× paid.
- Regression scenario (negative): a record held past its permanence window cancels with zero clawback.
