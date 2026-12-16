# Findings and fixes - grass fed

## CER-11 - RESOLVED (do not re-report)

- Evidence: the catalog row has `transition_years: 0`, so the 10% premium is in-year reachable (committed-artifact).

## CER-02 - Premium proration not published in every sale result (Medium, open)

- Fix: `resolveCertificationSale` - return `appliedPremiumCents`, `prorationBasis`, certification id.
- Regression: positive - reported premium equals cash delta; negative - no certification means zero.

## CER-07 - Certified applications never expire or renew (Medium, open)

- Fix: write `expiresAt` at certification; add a renewal action.

## CER-13 - Species-level coverage can over-claim a grass-fed premium (Medium, documented limit)

- Evidence: per-animal diet is not tracked; coverage is species-level and feedlot graded carcasses are excluded (catalog description, committed-artifact).
- Fix: `src/farmbench/engine/certifications.ts#resolveCertificationSale` - for `grass_fed`, require the lot's source herd to be a grazing herd (pasture/paddock assigned) before paying the premium.
- Regression: positive - a grazed lamb earns it; negative - a feedlot carcass does not.

## CER-14 - No fixed-seed premium proof (High for evidence)

- Fix: unit test enrolling grass-fed, completing records, selling milk, and asserting the 10% premium in cash; a feedlot carcass pays none.
