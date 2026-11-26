# Stage 4 — Nightly life and deadlines (crop insurance)

Verdict: **pass** — premium bills nightly on the due day, claims use 72-hour/7-day windows, and day-365 settlement is non-destructive with specific denial notices. Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| `insuranceBillingNight` has live caller | source-verified | `finance-system.ts#createFinanceSystem:22`; `insurance-night.ts:60` | pass |
| `insuranceSettlementNight` has live caller | source-verified | `finance-system.ts:23`; `insurance-night.ts:121` | pass |
| 72-hour notice + 7-day adjuster hold | source-verified | `insurance-engine.ts:585,588`; `insurance.ts:169-...` | pass |
| Dec-10 cutoff in `RMA_INSURANCE_DEADLINES` | source-verified | `insurance-engine.ts:22-27` | pass |
| Missed deadline path = notice, not crash | source-verified | `insurance-night.ts:279-303` (`INSURANCE_CLAIM_BLOCKED`) | pass |

## Full trace

- **Public tool/action + schema:** `report_crop_loss`, `appeal_insurance_denial`, `claim_prevented_planting`, `file_acreage_report`.
- **Registration/availability:** insurance tools phase M/A/E; acreage-report tool in finance registry.
- **Handler:** `reportCropLossNotice`, `cropClaimReadiness`, `insuranceAppealDecision`, `coverageVoidForFilings`.
- **Engine mutation:** claim markers on the policy, scheduled indemnity, notices.
- **Scheduler/Night:** `insuranceBillingNight` (5th), `insuranceSettlementNight` (7th), `settlementSweepsNight` in finance Night composer.
- **Persisted state/invariants:** `claimNoticeMet`, `adjusterHoldUntilDay`, `settledYear`.
- **Observation/alert:** all named insurance deadlines published by `namedDeadlines` (`observe-alerts.ts:425-483`).
- **Ledger/NAV:** premium/indemnity postings as traced.
- **Fix refs:** none blocking.
