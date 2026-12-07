# Stage 4 — Worst time to engage and deadline consequences

**Gate verdict: Partially functional** (INS-1 backdating; INS-2 appeal window).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Late notice code | Pass (naming drift INS-6) | `INSURANCE_CLAIM_LATE` returned and noticed (`insurance.ts:559-571`). |
| Blocked claim code | Pass | `INSURANCE_CLAIM_BLOCKED` written at settlement (`finance/insurance-night.ts:322-337`). |
| Filed code | Pass | `INSURANCE_CLAIM_FILED` (`insurance.ts:559-562`). |
| Codes from a real gate | Pass | `claimNoticeMet`, documents, hold (`insurance-engine.ts:864-894`). |
| Late request cannot be backdated | Fail | `lossDay` is caller-supplied (defaults today, only `<= currentDay`) (`insurance.ts:410-472`); no independent loss record. |
| 7-day hold enforced | Pass | `adjusterHoldUntilDay = reportedDay + 7` (`insurance-engine.ts:841`); readiness gate (`887-892`). |
| 60-day appeal enforced at boundary | Partial | Window exists but is anchored on loss day, not denial day (`insurance-engine.ts:565-566`; `insurance.ts:813-825`). |

## Trace

- **Tool / schema:** `report_crop_loss` (`lossDay`, `reportedDay` ignored), `appeal_insurance_denial`.
- **Handler:** `insurance.ts:340-590,759-901`.
- **Engine mutation:** `reportCropLossNotice`, `insuranceAppealDecision`.
- **Scheduler / Night:** settlement at day 365.
- **Persisted state / invariants:** claim clock and hold (`invariants-insurance.ts:68-101`).
- **Observation / alert:** notice codes; `observe-alerts.ts:3348` maps
  `INSURANCE_CLAIM_BLOCKED` to `appeal_insurance_denial`.
- **Ledger / NAV:** appeal payout posts to `other_income`.
- **Source symbols:** `reportCropLossNotice`, `insuranceAppealDecision`,
  `rmaClaimTimeliness`.
- **Evidence class:** source-verified; runtime not re-probed.

## Notes

`reportedDay` is forced to the current day, but `lossDay` is not. An agent can
claim a 30-day-old loss as if it occurred today and pass the 72-hour test.
The appeal deadline uses `lossDay + 60`, and denials are written at settlement,
so most appeals are already late. See INS-1 and INS-2.
