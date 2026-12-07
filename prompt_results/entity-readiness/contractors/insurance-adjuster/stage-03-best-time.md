# Stage 3 — Best time to engage

**Gate verdict: Partially functional** (INS-5 deadline-source drift).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| 72-hour notice exists | Pass | `CROP_CLAIM_NOTICE_DAYS = 3` (`insurance-engine.ts:753`); `rmaClaimTimeliness` (`calibrated-finance.ts:259-276`). |
| Valid only inside it | Partial | Late reports are accepted but marked late (`insurance-engine.ts:831-833`; `insurance.ts:559-571`). |
| Agent sees loss day and deadline | Pass | Response includes `lossDay`, `reportedDay`, `noticeDays`, `dec10CutoffDay`, `adjusterHoldUntilDay` (`insurance.ts:572-588`). |
| Sales closing / acreage / premium / Dec-10 visible | Pass | `get_insurance_status` returns `rmaDeadlines` (`observe.ts:1255`). |
| Deadlines consistent | Fail | Effective `RMA_DEADLINES` are 74/196/227/344 (`calibrated-finance.ts:216-225`) but `createInsurancePolicy` defaults are 15/137/200 (`insurance-engine.ts:198-200`); the prompt cites 15/137/200. |
| Enroll before closing | Pass | Rejects after `salesClosingDay` (`insurance.ts:262-272`). |
| Renew before closing | Pass | `insurance.ts:191-201`. |

## Trace

- **Tool / schema:** `report_crop_loss`, `enroll_insurance` (`action=renew`),
  `get_insurance_status`.
- **Handler:** notice recorded at `reportedDay = clock.day` (`insurance.ts:489`).
- **Engine mutation:** claim fields + adjuster hold (`insurance-engine.ts:835-844`).
- **Scheduler / Night:** hold cleared by day comparison; indemnity at day 365.
- **Persisted state / invariants:** claim clock validated in
  `invariants-insurance.ts:68-101`.
- **Observation / alert:** holdActive/holdCleared (`observe.ts:1197-1207`).
- **Ledger / NAV:** premium at `premiumDueDay` (`insurance-night.ts:56-128`).
- **Source symbols:** `CROP_CLAIM_NOTICE_DAYS`, `RMA_DEADLINES`,
  `rmaClaimTimeliness`.
- **Evidence class:** source-verified; runtime not re-probed.

## Notes

The catalog deadlines are the ones actually passed to enrolled policies
(`insurance.ts:314`); the policy defaults are legacy. See INS-5.
