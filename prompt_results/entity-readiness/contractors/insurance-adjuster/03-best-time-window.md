# 03 — Best time to engage (notice window, filing deadlines, discovery)

Verdict: **Partially functional**. The 72-hour notice window exists (`CROP_CLAIM_NOTICE_DAYS = 3`), the deadline table and per-policy deadlines are persisted and discoverable through `get_insurance_status` and the named-deadline wall, and the agent can see the loss day and the computed hold. But the 72-hour gate is trivially satisfied because `lossDay` defaults to today and is only cross-checked against the earliest harvest record, so a late loss with no harvest record can be backdated; and the RMA deadlines are converted to run days (15/137/168/285), not the Jan-based 74/196/227/344 the prompt names.

## Evidence matrix

| Check | Symbol / file | Result | Evidence |
|---|---|---|---|
| 72-hour constant | `CROP_CLAIM_NOTICE_DAYS = 3` (`insurance-engine.ts:1061`) | live in `reportCropLossNotice` via `rmaClaimTimeliness` | source-verified |
| Timeliness rule | `rmaClaimTimeliness` (`calibrated-finance.ts:266+`) | `reportedDay - lossDay > 3` → `late_72_hour_notice`; `lossDay > dec10` → `after_dec10_hard_cutoff` | source-verified |
| Agent sees loss day + hold | `report_crop_loss` response (`registry/insurance.ts:817-836`) | `lossDay`, `reportedDay`, `noticeMet`, `noticeDays`, `timelinessReason`, `adjusterHoldUntilDay`, `adjusterHoldDays`, `ready`, `readiness` | source-verified |
| Loss day authority | `recordedCropLossDay` (`insurance-engine.ts:1132`) | earliest `harvestLog` day for the crop/year only | source-verified |
| Loss day fallback | `registry/insurance.ts:644-660` | `lossDay = noticedLossDay ?? recordedLossDay ?? callerLossDay`; `callerLossDay` defaults to `currentDay` | source-verified |
| Backdating risk | same | no event-start/crop-death day is consulted; a stand kill with no harvest record takes the caller's day (default today) | source-verified (H-2) |
| RMA deadline table (Jan-based) | `RMA_DEADLINES` (`calibrated-finance.ts:214`) | salesClosing 74, acreageReport 196, premiumDue 227, dec10 344 | source-verified |
| Run-day conversion | `RMA_INSURANCE_DEADLINES` (`insurance-engine.ts:53`) | 15 / 137 / 168 / 285 | source-verified |
| Deadlines visible | `get_insurance_status` (`observe.ts:1331`) `rmaDeadlines`; `enroll_insurance` returns `salesClosingDueDay`, `finalPlantingRunDay` | yes (run-day numbers) | source-verified |
| Deadlines in observation | `namedDeadlines` (`observe-alerts.ts:907-958`) + `observe-views.ts:7693` | per-policy + global RMA rows within 60 days; dec10 cutoff always added | source-verified |
| Sales-closing gate | `enroll_insurance` (`registry/insurance.ts:439-451`) | `currentDay > 15` → `DEADLINE_PASSED` | source-verified |
| Acreage report gate | `file_acreage_report` (`registry/finance.ts:2087`) | `day > 137` → `DEADLINE_PASSED` `ACREAGE_REPORT_LATE` | source-verified |
| Premium due day | `insuranceBillingNight` (`insurance-night.ts:62`) | bills on `policy.premiumDueDay` (168) | source-verified |
| Dec-10 claim cutoff | `claim_prevented_planting` (`registry/insurance.ts:1010-1020`) + `rmaClaimTimeliness` | enforced | source-verified |
| Notice-window deadline surfaced | `buildObservation`/alerts | no 72-hour claim deadline or open-claim alert; only the static Dec-10 cutoff | source-verified (M-5) |

## Trace

- **Tool/action & schema.** `enroll_insurance` returns `salesClosingDueDay`, `eligibleAcres`, `finalPlantingRunDay`. `report_crop_loss` returns the notice/hold fields. `get_insurance_status` returns `rmaDeadlines` plus per-policy deadline fields.
- **Registration/availability.** All in M/A/E; reads `*`.
- **Handler → engine.** `report_crop_loss` computes `lossDay` from (already-noticed claim) → earliest harvest log → caller argument, then `reportCropLossNotice` sets `claimNoticeMet` and `adjusterHoldUntilDay = reportedDay + 7`.
- **Scheduler/Night.** The deadline conversions are static; the billing/settlement Night passes use `policy.premiumDueDay`, `day 365`.
- **Observation/alert.** `namedDeadlines` pushes `insurance:rma:sales_closing`, `insurance:rma:acreage_report`, `insurance:rma:premium_due`, `insurance:rma:dec10_cutoff` and per-policy copies; they only appear within 60 days, plus the always-added Dec-10 cutoff row.
- **Ledger/NAV.** Premium posts on day 168; indemnity on day 365.

## Notes and gaps

- The notice window is only meaningfully checked against a **harvest record**. A stand loss caused by a field event has no day-bearing crop record (`CropStand` has `plantingDay` and `deathCause`, not a death day), so the caller can pass any `lossDay` ≤ today, or simply omit it (default today). That defeats the "file within 72 hours" rule (H-2).
- The prompt names Jan-based days 74/196/227/344. The engine shows run days 15/137/168/285; both are internally consistent, but the API/lat.md do not publish the Jan basis alongside them (L-4).
- The per-policy deadline rows use the persisted values, so there is no catalog drift once enrolled.
