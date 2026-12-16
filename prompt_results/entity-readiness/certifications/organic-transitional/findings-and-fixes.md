# Findings and fixes - organic transitional

## CER-02 - Premium proration not published in every sale result (Medium, open)

- Evidence: 9% premium is prorated by enrolled acres / sale units and not reported everywhere (prompt note; source shape).
- Fix: `src/farmbench/engine/certifications.ts#resolveCertificationSale` - return `appliedPremiumCents`, `prorationBasis` and the certification id in every result.
- Regression: positive - a partial-acre sale's reported premium equals the cash delta; negative - no certification means zero.

## CER-07 - Certified applications never expire or renew (Medium, open)

- Fix: write `expiresAt` from the definition term at certification, and expose a renewal action.

## CER-08 - No fixed-seed premium proof (High for evidence)

- Fix: unit test enrolling, completing records, selling an eligible crop, and asserting the 9% premium is in the cash; an ineligible outlet pays none.

## CER-09 - RESOLVED (do not re-report)

- The transitional catalog row has `transition_years: 0`, so the 9% premium is in-year reachable (committed-artifact).
