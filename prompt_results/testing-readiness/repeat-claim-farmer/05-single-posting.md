# Path 5 - Single posting

Claim under test: cash and receivables must move once for the event, not three
times (`lat.md/finance.md#Night settlement`,
`lat.md/invariants.md#Foundation and extra`).

## Source evidence (source-verified)

- `src/farmbench/engine/ledger.ts#assertLedgerBalanced` (and the per-posting
  validation in `postLedgerEntry`) rejects an unbalanced entry, so a duplicate cannot simply balance.
- Prevented-planting dedupe is the persisted `funds[pp_claim:...]` key plus the
  scheduled item id (path 1).
- Non-crop settlements check `nonCropSettledClaimKey`/`isNonCropClaimSettled`
  and `claimPayoutCents` returns 0 for an already-settled claim.
- Crop indemnity posts at year-end Night once per policy/year through the
  settlement sweep, with `settledYear`/`settledCents` persisted and checked by
  `assertInsuranceState` (`lat.md/invariants.md#Foundation and extra`).
- `buildObservation` surfaces `INSURANCE_CLAIM_FILED`/`CLAIM_LATE` and the
  policy's claim fields, so the agent can see the claim is already on file.

## Observed state changes

One ledger posting per settled event; repeated filings leave state unchanged
(`ALREADY_FILED`).

## Rejection codes

`ALREADY_FILED`, `PRECONDITION_FAILED` on a settled policy, readiness reasons.

## Score effect

No duplicated indemnity; NAV moves once.

## Verdict

PASS (source-verified).
