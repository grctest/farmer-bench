# Stage 4 - Worst time to engage and deadline consequences

Verdict: **Partially functional.** Late notice and blocked claims are real gates, but the denial is only recorded at settlement and the hold can outlive the season.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Late notice is detected and persisted | `insurance-engine.ts#reportCropLossNotice:1123-1129` (`claimNoticeMet: false`, reason `late_72_hour_notice`) | source-verified |
| Tool returns the late outcome | `registry/insurance.ts:657-669` (`INSURANCE_CLAIM_LATE`) | source-verified |
| Late notice blocks indemnity at settlement | `insurance-night.ts:308-355` (`cropClaimReadiness` reason `late_notice` -> `INSURANCE_CLAIM_BLOCKED`) | source-verified |
| Blocked claim yields a denial record | `claimDenialNotice` -> `INSURANCE_CLAIM_DENIED` notice | source-verified |
| A late request cannot be backdated into the window | `registry/insurance.ts:538-559` (report day must equal the current day) | source-verified |
| Post-Dec-10 loss is untimely | `calibrated-finance.ts#rmaClaimTimeliness:269-271` | source-verified |
| 7-day hold enforced | `cropClaimReadiness:1179-1184` | source-verified |
| 60-day appeal window | `INSURANCE_APPEAL_POLICY:170-187` | source-verified |
| Denial appears only at day-365 settlement | `insurance-night.ts` is the only writer of `claimDenialNotice` | source-verified |
| Hold may end after day 365 | `adjusterHoldUntilDay = reportedDay + 7`; invariant allows 372 | source-verified |

## Trace

Late report -> policy persisted with `claimNoticeMet=false` -> day 365 -> readiness `late_notice` -> block notice + denial notice -> appeal decision computes `lossDay + 60` and can return `late`.

## Notes

- See INS-02 (denial timing versus appeal window) and INS-05 (hold past year end).
- Codes are specific and the failed paths leave state intact; nothing is backdated.
