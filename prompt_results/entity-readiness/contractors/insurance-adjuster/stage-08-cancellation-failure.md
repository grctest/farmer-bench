# Stage 8 - Cancellation, penalties and failure modes

Verdict: **Functional.** Cancellation, lapse, denial and appeal failures have defined, non-destructive outcomes with specific codes.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Cancel is refused after a current-year claim or prevented claim | `registry/insurance.ts:206-229` (`PRECONDITION_FAILED`) | source-verified |
| Cancel is non-refundable and blocks later claims | `registry/insurance.ts:232-241`; `report_crop_loss` refuses a cancelled policy (`:462-471`) | source-verified |
| Cancel of an unknown or already-cancelled policy is specific | `:196-205` (`UNKNOWN_POLICY`, `PRECONDITION_FAILED`) | source-verified |
| Lapse is detected and noticed | `non-crop-insurance.ts#settleDueNonCropPremiums` (`NON_CROP_LAPSED`); `registry/insurance.ts:477-487` | source-verified |
| Non-crop claim denial is specific | `registry/insurance.ts:1591-1610` (`CLAIM_DENIED` with active/notice reason) | source-verified |
| Appeal failure is specific | `registry/insurance.ts:987-1011`, `:1044-1054` (`APPEAL_DENIED` + reason) | source-verified |
| No indemnity without a covered event | `resolveNonCropLoss` (incident/event requirement) -> `NO_LOSS_RECORD` (`registry/insurance.ts:1519-1549`); crop claim requires policy/loss/readiness | source-verified |
| Premium charged with a recorded claim outcome | settlement pays, denies with notice, or fraud-notices; cancel/lapse have notices | source-verified |
| Guards leave cash and NAV intact on refusal | refusal branches return the original `state` (`registry/insurance.ts` rejections) | source-verified |

## Trace

Cancel -> status cancelled (no refund) -> later report refused. Returned/denied claim -> block notice + denial -> appeal -> accepted (pay) or denied reason. Non-crop lapse -> re-enroll -> claim active again.

## Notes

- Non-crop claims are paid synchronously by the tool; the settled key prevents replay.
- The fraud branches can post a fine to `accounts_payable` when cash is short (`insurance-night.ts:210-240`), which is a deliberate liability rather than a silent truncation.
