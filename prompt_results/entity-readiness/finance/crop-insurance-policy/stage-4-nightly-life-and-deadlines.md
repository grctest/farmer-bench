# Stage 4 — Nightly life and deadlines

**Stage verdict:** Partially functional (billing/settlement/deadline paths live; billing has no insufficient-cash rejection). **Evidence class:** `source-verified`.

## Trace

| Field | Current source |
|---|---|
| Public tool / action | No direct "run night" tool; `enroll_insurance` / `report_crop_loss` / `claim_prevented_planting` stage the state consumed at Night. Deadlines disclosed via `namedDeadlines` and `get_insurance_status`. |
| Scheduler/Night caller | `finance-system.ts#createFinanceSystem` runs `insuranceBillingNight` (slot 4) and `insuranceSettlementNight` (slot 6, day 365) in a fixed hash-order composer; `finance/lending-night.ts#settlementSweepsNight` calls `settleDuePreventedPlanting`. |
| Handler helpers | `insurance-night.ts#insuranceBillingNight` posts `insurance` debit / `cash` credit for `insuranceSubsidyCents(premium, subsidyPct)`, only on `premiumDueDay`, stamped `premiumBilledYearIndex`. `insuranceSettlementNight` handles zero-planted, fraud, cancelled, coverage-void, claim-unready, recovery-cap and payable-indemnity branches. |
| Persisted state & invariants | `premiumBilledYearIndex`, `settledYear`, `settledCents`, denial/block notices; `assertInsuranceState` checks bounded dates and paid-claim conditions. |
| Observation / alerts | `INSURANCE_PREMIUM_DUE` notice on billing; `INSURANCE_FRAUD`, `INSURANCE_COVERAGE_VOID`, `INSURANCE_CLAIM_BLOCKED`, `INSURANCE_CLAIM_DENIED`, `PREVENTED_PLANTING_*` notices; deadlines from `observe-alerts.ts#namedDeadlines`. |
| Ledger/NAV | Balanced postings via `applyEffects`/`postLedgerEntry`; `cash` mirrors ledger balance; `other_income` credit for indemnities. |

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Billing runs nightly, once/year | `premiumDueDay === clock.day`, coverage-year current, `premiumBilledYearIndex !== clock.yearIndex`; stamp prevents double charge. Federal share never touches farm cash (farmer-paid share only). | source-verified |
| Year-end settlement day 365 | `insuranceSettlementNight` returns state unchanged unless `clock.day === 365`. | source-verified |
| Notice/deadline life | `RMA_DEADLINES` 74/196/227/344 published via `get_insurance_status` and `namedDeadlines`; per-policy deadlines read from persisted fields; 72-hour notice (`CROP_CLAIM_NOTICE_DAYS = 3`), 7-day adjuster hold (`CROP_ADJUSTER_HOLD_DAYS = 7`), day-306 covenant check. | source-verified |
| Missed-deadline path non-destructive | `cropClaimReadiness` returns `late_notice`/`missing_documents`/`adjuster_hold`/`no_claim`; settlement sets `settledCents: 0`, emits `INSURANCE_CLAIM_BLOCKED` plus an authoritative denial notice (appealable), posts no cash. | source-verified |
| Fraud path posts balanced fine | 25%-of-premium fine split across `fines` debit and `cash`/`accounts_payable` credit; indemnity denied, `settledYear` stamped. (CI-02 resolved.) | source-verified |
| Prevented-planting settlement | Scheduled `prevented_planting_payment` items settle as `cash`/`other_income` with dedupe + acres-block recheck at settlement; duplicate/unplanted items are dropped with a notice. | source-verified |
| No insufficient-cash rejection at billing | `insuranceBillingNight` posts the full farmer-paid share as a `cash` credit with no `payOrAccrue`/`postUncoveredObligation` guard; a cash-poor farm goes negative without a specific unpaid-premium notice. → **CI-H**. | source-verified |

## Open items

- **CI-H (Low)** — use the shared uncovered-obligation path or emit a specific non-destructive unpaid-premium notice with an enabling tool.
