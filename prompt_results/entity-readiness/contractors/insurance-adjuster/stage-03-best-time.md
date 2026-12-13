# Stage 3 - Best time to engage

Verdict: **Functional.** Notice and enrollment clocks are live and the deadlines are visible.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| 72-hour notice window | `insurance-engine.ts#CROP_CLAIM_NOTICE_DAYS:1030`; `rmaClaimTimeliness` in `calibrated-finance.ts:259-276` | source-verified |
| Notice outcome computed from loss/report days | `reportCropLossNotice:1123-1129` | source-verified |
| Loss and report days cannot be backdated/future-dated | `registry/insurance.ts:538-570` (report must equal current day; loss <= current) | source-verified |
| Policy must cover the loss day | `insurance-engine.ts#cropPolicyCoversDay:250-261`; `reportCropLossNotice:1120-1122` | source-verified |
| Sales-closing, acreage, premium, Dec-10 deadlines exposed | `insurance-engine.ts#RMA_INSURANCE_DEADLINES:56-61`; `get_insurance_status` `rmaDeadlines` (`observe.ts:1254`) | source-verified |
| RMA calendar values | `calibrated-finance.ts#RMA_DEADLINES:216-225` (74/196/227/344) | source-verified |
| Prevented planting needs an active event, final-planting and Dec-10 gates | `registry/insurance.ts:713-764` | source-verified |
| Agent sees loss day and hold day after filing | `report_crop_loss` data `lossDay`, `adjusterHoldUntilDay`, `dec10CutoffDay` (`registry/insurance.ts:670-684`) | source-verified |

## Trace

Enroll/renew before sales closing (day 74 for RMA; the production-report filing is due day 15) -> loss occurs -> report same day within 72 hours -> hold day = report + 7 -> settlement at day 365.

## Notes

- Best practice: report immediately after a covered event; the tool stamps the current day and the 72h window is measured from the persisted loss day.
- The prompt's day numbers (15/137/200) are the compliance-filing calendar, not the RMA policy calendar (see `verification.md`).
