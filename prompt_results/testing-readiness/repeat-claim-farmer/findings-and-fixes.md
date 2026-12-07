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

## M2 — Coinsurance is not enforced at non-crop claim settlement

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/insurance.ts#enroll_non_crop_policy` (`requiredCents` at line 1066), `src/farmbench/engine/non-crop-insurance.ts#claimPayoutCents` / `coinsurancePenaltyFactor` (`non-crop-insurance.ts:67-80, 120-145`)
- **Why:** `requiredCents` is stored as `0.8 * sumInsuredCents`, so when `carriedCents == sumInsuredCents` the penalty factor is `1.25` clamped to `1`. An asset insured at a fraction of its replacement value recovers 100% of the loss. The status view (`non-crop-insurance.ts:874`) can show a penalty the claim path never applies.
- **Exact fix:** At enrolment (or claim) compute `requiredCents` from the asset's replacement/book value, not from `sumInsuredCents`; pass that value into `claimPayoutCents`. If replacement value is unavailable at enrolment, resolve it from `nonCropAssetClass`/asset state at claim time and reject the claim when it cannot be determined.
- **Positive regression:** A policy with `sumInsured = 50%` of replacement pays `50/80 = 62.5%` of the loss, matching `coinsurancePenaltyFactor`.
- **Negative regression:** A policy carrying the full 80% requirement still pays 100% (factor clamped at 1), and the status `penaltyFactor` equals the factor used in the payout.

## L1 — `lossDay` omitted from `ignoredArgs`

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/insurance.ts#claim_non_crop_loss` (`ignoredArgs` at 1170-1172)
- **Why:** The result tells the agent only that `reportedDay` was ignored. `lossDay` is honoured, which hides the M1 behaviour from the caller.
- **Exact fix:** Once M1 makes `lossDay` engine-derived, add it to `ignoredArgs` alongside `reportedDay`.
- **Positive regression:** Result data contains `ignoredArgs: ['lossDay','reportedDay']` when both are supplied.
- **Negative regression:** No `ignoredArgs` entry appears when the caller supplies neither key.
