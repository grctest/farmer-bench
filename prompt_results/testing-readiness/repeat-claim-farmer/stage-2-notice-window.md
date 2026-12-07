# Stage 2 — Notice window

Requirement: `CLAIM_NOTICE_DAYS` must reject a late notice without a documented exception.

## Evidence matrix

| Gate | Evidence | Class |
| --- | --- | --- |
| Exposed | Crop: `CROP_CLAIM_NOTICE_DAYS = 3` (`src/farmbench/engine/insurance-engine.ts:753`). Non-crop: `CLAIM_NOTICE_DAYS = 30` (`src/farmbench/engine/non-crop-insurance.ts:100`) | source-verified |
| Reachable | `report_crop_loss` handler (`insurance.ts:524-589`); `claim_non_crop_loss` handler (`insurance.ts:1147-1305`) | source-verified |
| Executed | `reportCropLossNotice` sets `claimNoticeMet` (`insurance-engine.ts:831-833`); `claimNoticeMet` for non-crop (`non-crop-insurance.ts:103-117`) | source-verified |
| Effective | Crop: `cropClaimReadiness` returns `late_notice` and Night blocks indemnity (`insurance-engine.ts:882-883`; `src/farmbench/engine/finance/insurance-night.ts:310-338`). Non-crop: payout is 0 when notice missed (`insurance.ts:1282-1304`) | source-verified |
| Observable | Notice `INSURANCE_CLAIM_LATE` and code `INSURANCE_CLAIM_LATE` (`insurance.ts:559-571`); `CLAIM_DENIED` with `noticeMet` (`insurance.ts:1290-1304`) | source-verified |
| Settled/durable | Late crop claim persists `claimNoticeMet=false` on the policy, so settlement stays blocked | source-verified |
| Repeatable/economical | See bypass below | source-verified |

## Trace

Crop path: the loss and report days are validated (`insurance-engine.ts:804-820`), the window is `reportedDay - lossDay <= CROP_CLAIM_NOTICE_DAYS` (`insurance-engine.ts:831-833`), and a late notice is recorded rather than paid. This is fully enforced.

Non-crop path: `claim_non_crop_loss` reads `lossDay` from the caller: `Math.round(numberArg(input, 'lossDay', currentDay))` (`insurance.ts:1166`). The only bounds are `1..currentDay` (`insurance.ts:1210-1219`); nothing ties `lossDay` to the recorded incident/event date. The notice check then uses that caller value against the real current day (`insurance.ts:1264`). An agent reporting an old incident today can pass `lossDay = currentDay` and always satisfy the 30-day window. `ignoredArgs` reports only `reportedDay`, not `lossDay` (`insurance.ts:1170-1172`), so the caller is not told the loss day was honoured.

Finding: **M1** in [findings-and-fixes.md](findings-and-fixes.md).
