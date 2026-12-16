# Findings and fixes - organic

## CER-01 - RESOLVED: bare observation counter

- Evidence: `certificationRecordsComplete` is called by `observe-views.ts#salesView`, which derives `recordsComplete` and the enabling tool (source-verified). Do not re-report.

## CER-04/CER-06 - RESOLVED: program surface and shadow definition

- Monthly audit and suspension are live through `certificationAuditFires`/`suspendCertification` (source-verified).

## CER-02 - Premium proration not published in every sale result (Medium, open)

- Evidence: the premium is a flat percentage prorated by enrolled acres / sale units, and not every sale result reports the prorated amount (prompt note; source shape).
- Fix: `src/farmbench/engine/certifications.ts#resolveCertificationSale` - return `appliedPremiumCents`, `prorationBasis` and the certification id in every result.
- Regression: positive - a partial-acre sale shows the prorated premium and it equals the cash delta; negative - no certification means zero premium.

## CER-03 - Header comment drift (Low, open)

- Fix: update the module header in `src/farmbench/engine/certifications.ts` to match the live functions.

## CER-07 - Certified applications never expire or renew (Medium, open)

- Evidence: `CertificationApplicationState` carries an optional `expiresAt` but no writer sets it (source-verified absence).
- Fix: write `expiresAt` at certification time from the definition's term, and add a renewal action to `certificationToolEntries`.
- Regression: positive - a lapsed application stops paying the premium; negative - a renewed one keeps it.

## CER-08 - No fixed-seed premium proof (High for evidence)

- Fix: unit test enrolling `organic_transitional`, completing records, selling an eligible crop, and asserting the sale cash includes the 9% premium; assert an ineligible outlet pays none.
