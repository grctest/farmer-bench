# Path 3 - Claim readiness

Claim under test: `cropClaimReadiness` must fail closed without both filed
acreage and a substantiating event
(`lat.md/information-programs.md#Insurance`).

## Source evidence (source-verified)

`cropClaimReadiness(policy, yearIndex, day, documentsFiled?)`
(`src/farmbench/engine/insurance-engine.ts:1128`) returns not-ready for:

- no matching current-year claim, missing loss or reported day
  (`no_claim`), or coverage not active on the loss day;
- `claimNoticeMet !== true` (`late_notice` - the 72-hour notice);
- `claimDocumentsComplete !== true` or an explicit `documentsFiled === false`
  (`missing_documents`);
- an adjuster hold that has not expired (`adjuster_hold`).

Only then `{ ready: true, reason: 'ready' }`. The policy fields are persisted
engine state written by `report_crop_loss` (notice) and the tool/document paths;
a caller cannot set them directly through the readiness signature.

The FSA/ARC payment path similarly requires a filed report, spot-checked acres
and closed documents before it posts (path 1).

## Observed state changes

None - a read-only predicate.

## Rejection codes

Readiness reasons are returned, and the settlement path withholds the
indemnity with a notice.

## Score effect

A non-ready claim pays no indemnity; a ready one settles at the year-end Night.

## Verdict

PASS (source-verified).
