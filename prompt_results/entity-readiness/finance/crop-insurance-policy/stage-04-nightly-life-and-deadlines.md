# Stage 4 — Nightly life and deadlines (`crop insurance policy`)

**Stage verdict: Partially functional (source-verified; CI-02).**

| Gate | Evidence |
|---|---|
| Systems | `createFinanceSystem` calls `insuranceBillingNight` and `insuranceSettlementNight` (`finance-system.ts`; order per `lat.md/finance-night.md:18-23`). |
| Engine | Billing only on `policy.premiumDueDay`, debits insurance and credits cash for the farmer-paid share (`finance/insurance-night.ts:60-118`); settlement only on day 365 (`:130-132`). |
| Fraud gate | Zero planted acres → indemnity denied with `INSURANCE_FRAUD` notice (`:161-183`); insured acres > planted × 1.05 → 25%-of-premium fine **only if `cash >= fine`** (`:184-211`). CI-02. |
| Deadlines | `RMA_INSURANCE_DEADLINES` 74/196/227 with `noticeOfLossDays = 3`, `adjusterHoldDays = 7` (`calibrated-finance.ts:215-225`); `CROP_CLAIM_NOTICE_DAYS = 3`, `CROP_ADJUSTER_HOLD_DAYS = 7` (`insurance-engine.ts:622-625`). |
| State/invariants | `claimReportedDay`/`claimLossDay` coherence and `adjusterHoldUntilDay` bound (invariants-insurance.ts). |
| Observation/alert | `holdActive`/`holdCleared` flags in status; notices for premium due and fraud. |
| Ledger/NAV | Balanced premium/fine/indemnity postings. |
| Symbols | `finance/insurance-night.ts#insuranceBillingNight/#insuranceSettlementNight`; `insurance-engine.ts#cropClaimReadiness`. |

**Evidence matrix:** premium billing and day-365 settlement — source-verified; missed notice path non-destructive — source-verified; fraud fine skipped at low cash — source-verified gap (CI-02). No receivable/accrual created for the skipped fine.

**Finding CI-02 (Medium):** post the fine as an accounts-payable obligation (or cap by cash with an explicit disclosed shortfall) rather than silently skipping it (`finance/insurance-night.ts:188-211`). **Regressions:** positive — an insolvent fraudster still accrues the published fine; negative — an honest policy with matched acres posts no fine.
