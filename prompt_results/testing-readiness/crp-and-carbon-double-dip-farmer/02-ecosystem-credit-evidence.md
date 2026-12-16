# Ecosystem credit evidence

Covers `lat.md/marketing-channels.md#Ecosystem markets` (committed-artifact) against source
(source-verified).

## Verification

`verifyEcosystemCreditsFromState` (`src/farmbench/engine/ecosystem-markets.ts:557`):

1. requires valid evidence (`ecosystemEvidenceValid`) that resolves to a real field;
2. re-runs `ecosystemFieldPracticeEligible` against persisted field state and filed
   operations (`loggedActions` from state when the caller supplies none);
3. rejects a stacking conflict with another record on the same field-year;
4. only then issues credits.

`ecosystemEvidenceKind` selects a current-year soil test or fresh imagery for the
soil-test and remote-sensing programmes. The one-year helper allows at most one
verification per crop year, and enrollment is guarded by
`ecosystemEnrollmentDuplicate` (one record per program-field-year).

## Observed outcome

Selling credits with no operations evidence fails closed: the record is marked `rejected`
with `creditsIssued: 0` and reasons. No cash is paid and no NAV is booked. A caller's
`loggedActions` cannot substitute for state when state is available.
