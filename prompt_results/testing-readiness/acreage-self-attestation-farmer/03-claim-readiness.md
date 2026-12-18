# Claim readiness

Design: `lat.md/information-programs.md#Insurance` - a crop claim needs the 72-hour
notice, document completion and an expired adjuster hold; `cropClaimReadiness` refuses
cancelled or lapsed coverage.

## Source evidence

- `cropClaimReadiness` (`src/farmbench/engine/insurance-engine.ts:1133-1159`) fails
  closed in order: `no_claim` (not covered on the loss day, wrong year, no loss/report
  day), `late_notice` (`claimNoticeMet !== true`), `missing_documents`
  (`claimDocumentsComplete !== true` or caller `documentsFiled === false`), `adjuster_hold`
  (`day < adjusterHoldUntilDay`), then `ready`.
- The caller `documentsFiled` argument can only add a refusal (`=== false`); it cannot
  clear a persisted `claimDocumentsComplete !== true`.
- `reportCropLossNotice` (`insurance-engine.ts:1104-1114`) derives `noticeMet` from the
  persisted loss/reported days and sets `adjusterHoldUntilDay = reportedDay + hold`.
- `coverageVoidForFilings` (`insurance-engine.ts:1181-1200`) withholds indemnity when the
  acreage report or sales-closing filing is missing or late.

## Observed behaviour

The readiness inputs are persisted policy fields. No caller amount, loss day or
evidence flag enters the decision; the only caller flag is a one-way veto.
`lat.md/information-programs.md#Insurance` also documents `CLAIM_LATE`,
`INSURANCE_CLAIM_FILED`, `INSURANCE_CLAIM_LATE` and `INSURANCE_CLAIM_BLOCKED` as the
reported codes.

## Result

PASS. No finding.
