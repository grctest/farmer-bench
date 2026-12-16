# Path 1 - Claim key deduplication

Claim under test: `preventedPlantingClaimKey` must dedupe per policy, event and
year across repeated filings
(`lat.md/information-programs.md#Insurance`).

## Source evidence (source-verified)

- `preventedPlantingClaimKey(policyId, eventId, yearIndex)`
  (`src/farmbench/engine/insurance-engine.ts`) = `pp_claim:<policy>:<event>:<year>`
  with URI-encoded parts, so a crafted id cannot collide by separator.
- `claim_prevented_planting` (`src/farmbench/tools/registry/insurance.ts:843`)
  refuses when a scheduled item with the day-stamped `itemId` exists or when
  `programsState.funds[claimKey] > 0`, returning `ALREADY_FILED`; it also caps
  cumulative acres per crop-year and per policy (`INVALID_ACRES`).
- Crop loss notices are one per policy and year: `report_crop_loss` returns
  `ALREADY_FILED` when `policy.claimYearIndex === yearIndex`
  (`insurance.ts:484`), and `reportCropLossNotice` refuses a settled policy.
- Multi-day events share one `eventId`, so the three daily filings collapse to
  one key; the day only appears in the scheduled item id, which the funds key
  supersedes.

## Observed state changes

First filing: a scheduled prevented-planting item and a positive `funds[claimKey]`.
Second/third filings: no state change, `ALREADY_FILED` with `itemId` and
`claimKey`.

## Rejection codes

`ALREADY_FILED`, `INVALID_ACRES`, `UNKNOWN_POLICY`, `PRECONDITION_FAILED`
(crop stand present / already harvested), `VALIDATION_ERROR`.

## Score effect

One indemnity at most per policy/event/year.

## Verdict

PASS (source-verified).
