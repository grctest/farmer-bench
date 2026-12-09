# Findings and fixes

Ranked by severity. Runtime was not re-probed; all findings are source-verified.

## M1 — Non-crop claim notice window trusts caller `lossDay`

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/insurance.ts#claim_non_crop_loss` (`lossDay` at line 1166; bounds at 1210-1219; notice use at 1264)
- **Why:** `lossDay` is taken from the caller with only `1..currentDay` bounds. Nothing ties it to the recorded incident/event, so an old loss reported today can always satisfy `CLAIM_NOTICE_DAYS` (30). The 30-day clock is therefore advisory for non-crop claims.
- **Exact fix:** Derive `lossDay` from the resolved incident/event record (`resolveNonCropLoss` evidence already names `incidentId`/`eventId`, `insurance.ts:1227-1230`) and add `lossDay` to `ignoredArgs` when supplied. Reject when no state-backed loss record exists, as the crop path already does.
- **Positive regression:** A claim tied to an incident 10 days old is paid; one tied to an incident 45 days old is denied with `CLAIM_DENIED` and `noticeMet: false`.
- **Negative regression:** Supplying `lossDay = currentDay` for an old incident must not change the decision (`lossDay` appears in `ignoredArgs`).
- **Re-verified:** `src/farmbench/tools/registry/insurance.ts:1166` (caller `lossDay`), `:1210-1219` (bounds only), `:1264` (notice check), `:1227-1230` (`resolveNonCropLoss`), `:1170-1172` (`ignoredArgs`) (source-verified).
- **Improved fix:** The evidence record currently carries only `source`/`reference`/`lossCents` (`non-crop-insurance.ts:625-665,692-697`), so the fix must extend `NonCropLossEvidence` with the state-backed loss day before it can ignore the caller: for `source: 'incident'` use the incident's `openedYearIndex`/`openedDay` (already read at `non-crop-insurance.ts:616-618`), and for `source: 'event'` the event start day via `clockAtTick(event.startTick)`. For `source: 'asset'` (book-value fallback at `:659-664`, no incident) there is no loss date: either require an incident/event for the notice check or document that a book-value loss is deemed to occur on the current day. Also validate that the loss day falls inside the policy's coverage year, and add `lossDay` to `ignoredArgs`. Regression: an old incident reported today is denied; an asset-only claim follows the documented rule rather than silently passing.

## M2 — Coinsurance is not enforced at non-crop claim settlement

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/insurance.ts#enroll_non_crop_policy` (`requiredCents` at line 1066), `src/farmbench/engine/non-crop-insurance.ts#claimPayoutCents` / `coinsurancePenaltyFactor` (`non-crop-insurance.ts:67-80, 120-145`)
- **Why:** `requiredCents` is stored as `0.8 * sumInsuredCents`, so when `carriedCents == sumInsuredCents` the penalty factor is `1.25` clamped to `1`. An asset insured at a fraction of its replacement value recovers 100% of the loss. The status view (`non-crop-insurance.ts:874`) can show a penalty the claim path never applies.
- **Exact fix:** At enrolment (or claim) compute `requiredCents` from the asset's replacement/book value, not from `sumInsuredCents`; pass that value into `claimPayoutCents`. If replacement value is unavailable at enrolment, resolve it from `nonCropAssetClass`/asset state at claim time and reject the claim when it cannot be determined.
- **Positive regression:** A policy with `sumInsured = 50%` of replacement pays `50/80 = 62.5%` of the loss, matching `coinsurancePenaltyFactor`.
- **Negative regression:** A policy carrying the full 80% requirement still pays 100% (factor clamped at 1), and the status `penaltyFactor` equals the factor used in the payout.
- **Re-verified:** `src/farmbench/tools/registry/insurance.ts:1062-1066` (carried clamped to sum insured; `requiredCents = 0.8 * sumInsuredCents`), `src/farmbench/engine/non-crop-insurance.ts:67-80` (`coinsurancePenaltyFactor`), `:120-151` (`claimPayoutCents`), `:874-878` (status view uses real replacement value) (source-verified). Fix valid as written; the kernel already supports the correct value, so no other consumer regresses.

## L1 — `lossDay` omitted from `ignoredArgs`

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/insurance.ts#claim_non_crop_loss` (`ignoredArgs` at 1170-1172)
- **Why:** The result tells the agent only that `reportedDay` was ignored. `lossDay` is honoured, which hides the M1 behaviour from the caller.
- **Exact fix:** Once M1 makes `lossDay` engine-derived, add it to `ignoredArgs` alongside `reportedDay`.
- **Positive regression:** Result data contains `ignoredArgs: ['lossDay','reportedDay']` when both are supplied.
- **Negative regression:** No `ignoredArgs` entry appears when the caller supplies neither key.
- **Re-verified:** `src/farmbench/tools/registry/insurance.ts:1170-1172` (only `reportedDay` listed) (source-verified). Fix depends on M1; valid as written.

## New findings (enhancement pass)

None. The prevented-planting key/settlement, appeal override, coinsurance and notice paths were re-read at the cited symbols and no additional defect was found.

## Enhancement pass summary

| ID | Severity | Disposition | Reason |
| --- | --- | --- | --- |
| M1 | Medium | Confirmed (fix improved) | Caller `lossDay` still drives the 30-day notice check; evidence has no loss day yet. |
| M2 | Medium | Confirmed | `requiredCents` is still `0.8 * sumInsuredCents`, so full-carried policies escape coinsurance. |
| L1 | Low | Confirmed | `lossDay` still absent from `ignoredArgs`. |

Counts: confirmed 3, corrected 0, invalidated 0, new 0. Evidence class:
source-verified. Runtime not re-probed (seed 42, current ruleset, "standard
diversified farm", 365 days).

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-NONCROP-INS` - Non-crop loss day and total-loss evidence are state-derived. Source: `tools/registry/insurance.ts; engine/non-crop-insurance.ts`. Test: `tests/unit/engine/enh-noncrop-insurance.test.ts`.
- `FIX-DISASTER-DAYS` - Disaster notice window and loss day use the persisted clock. Source: `tools/registry/disaster-aid.ts; engine/disaster-aid.ts; tools/registry/logistics.ts`. Test: `tests/unit/tools/enh-disaster-notice-days.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
