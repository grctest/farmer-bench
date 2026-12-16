# Findings and fixes - welfare certified

## CER-10 - RESOLVED (do not re-report)

- Evidence: `send_to_processing` calls `recordWelfareReputation` with the state-derived welfare score and reads standing back (source-verified).

## CER-09 - RESOLVED

- Evidence: the catalog row has `transition_years: 0`, so the 8% premium is in-year reachable (committed-artifact).

## CER-02 - Premium proration not published in every sale result (Medium, open)

- Fix: `resolveCertificationSale` - return `appliedPremiumCents`, `prorationBasis`, certification id.
- Regression: positive - reported premium equals the cash delta; negative - no certification means zero.

## CER-07 - Certified applications never expire or renew (Medium, open)

- Fix: write `expiresAt` at certification and add a renewal action.

## CER-11 - Welfare enrolment gate is asserted by the brief, not proven at source (Medium)

- Evidence: `apply_certification` has the generic state gate; the welfare-specific predicate was not re-read end to end.
- Fix: `src/farmbench/tools/registry/certification.ts` - require `herdWelfare` >= `WELFARE_MINIMUM_STANDARD` for welfare applications, and publish the refusal reason.
- Regression: positive - a low-welfare herd is refused with a reason; negative - a healthy herd enrols.

## CER-12 - No fixed-seed premium proof (High for evidence)

- Fix: unit test enrolling welfare, completing records, selling a livestock product, and asserting the 8% premium in cash; an ineligible outlet pays none.
