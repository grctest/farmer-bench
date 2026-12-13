# Stage 2 - Notice window

Claim path: `claim_non_crop_loss` (30-day `CLAIM_NOTICE_DAYS`) and
`report_crop_loss` (72-hour `CROP_CLAIM_NOTICE_DAYS`).

Design intent: [[lat.md/information-programs.md#Insurance]] - the notice window
is enforced at settlement; a late notice needs a documented exception.

## Source verification

- `CLAIM_NOTICE_DAYS = 30` and `claimNoticeMet`
  ([[src/farmbench/engine/non-crop-insurance.ts#CLAIM_NOTICE_DAYS]],
  [[src/farmbench/engine/non-crop-insurance.ts#claimNoticeMet]],
  non-crop-insurance.ts:100-117): throws on a report before the loss and on
  non-integer days, returns false when already settled, otherwise requires
  `reported - loss <= noticeDays`.
- The non-crop tool derives the loss day from the recorded incident or active
  event, never from the caller (`nonCropObservedLoss`,
  registry/insurance.ts:134-173), and refuses with `CLAIM_DENIED` and
  `noticeDays: CLAIM_NOTICE_DAYS` when the window is missed or the policy
  lapsed (registry/insurance.ts:1570-1610). A caller `lossDay` is echoed only.
- The crop path uses `rmaClaimTimeliness`
  ([[src/farmbench/engine/calibrated-finance.ts#rmaClaimTimeliness]],
  calibrated-finance.ts:259-276): `late_72_hour_notice` or
  `after_dec10_hard_cutoff` set `claimNoticeMet` false in
  [[src/farmbench/engine/insurance-engine.ts#reportCropLossNotice]]
  (insurance-engine.ts:1095-1141), and settlement blocks the indemnity.
  No exception path exists, so a late notice is always rejected.

## State effect (source-derived)

A late or pre-loss report is rejected or recorded as not noticed; the
indemnity is denied at settlement with a denial notice. No cash posts.

## Verdict

Effective. Runtime not re-probed.
