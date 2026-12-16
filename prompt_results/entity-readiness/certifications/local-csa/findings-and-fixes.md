# Findings and fixes - local CSA

## CER-12 - Outlet resolver receives a boolean instead of the catalog certification id (Medium, open)

- Evidence: the outlet check is told whether a certification exists, not which one, so two certifications on the same outlet cannot be distinguished and the wrong premium could be selected (prompt note; source shape).
- Fix: `src/farmbench/engine/certifications.ts#resolveCertificationSale` - pass the catalog certification id through the outlet match instead of a boolean, and match it against the outlet's declared certification value.
- Regression: positive - an outlet requiring `local_csa` pays the CSA premium and an outlet requiring `organic_transitional` pays the organic one; negative - an outlet with no requirement pays none.

## CER-02 - Premium proration not published in every sale result (Medium, open)

- Fix: return `appliedPremiumCents`, `prorationBasis` and certification id in every sale result.
- Regression: positive - reported premium equals cash delta; negative - no certification means zero.

## CER-07 - Certified applications never expire or renew (Medium, open)

- Fix: write `expiresAt` at certification; add renewal.

## CER-15 - No fixed-seed premium proof (High for evidence)

- Fix: unit test enrolling local CSA, completing records, selling through a certification-requiring direct channel, and asserting the 12% premium; a non-requiring channel pays none.
