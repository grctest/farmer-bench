# Path 2 - Notice window

Claim under test: `CLAIM_NOTICE_DAYS` must reject a late notice without a
documented exception (`lat.md/events-markets.md#Events`).

## Source evidence (source-verified)

- Crop claims: `CROP_CLAIM_NOTICE_DAYS` = 3
  (`src/farmbench/engine/insurance-engine.ts:998`). `reportCropLossNotice`
  computes `noticeMet = rmaClaimTimeliness(...).timely && reportedDay - lossDay
  <= 3` and stores `claimTimelinessReason`; a loss reported before it happened
  throws, as does a loss outside the coverage window.
- Non-crop claims: `CLAIM_NOTICE_DAYS` = 30
  (`src/farmbench/engine/non-crop-insurance.ts:98`), consumed by the notice
  helper at `:104` and by `claimPayoutCents` through `noticeMet`.
- `cropClaimReadiness` returns `late_notice` when `claimNoticeMet !== true`, so
  a late notice cannot reach indemnity settlement.
- Dates are derived from the clock by the tool, not supplied by the caller
  (`lat.md/information-programs.md#Insurance`).

## Observed state changes

A notice stamps `claimLossDay`, `claimReportedDay`, `claimNoticeMet`,
`adjusterHoldUntilDay` and `claimDocumentsComplete` on the policy.

## Rejection codes

`ALREADY_FILED` (second notice in the year), readiness `late_notice`,
`RangeError` for impossible dates.

## Score effect

A late claim pays no indemnity.

## Verdict

PASS (source-verified).
