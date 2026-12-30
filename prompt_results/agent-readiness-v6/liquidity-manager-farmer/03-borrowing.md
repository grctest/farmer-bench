# 03 — Borrowing

## Scope

`borrow_operating_line` (`M/A/E`), `request_credit` (`M/A/E`) for term products, and `request_emergency_micro` (`M/A/E`) within its cap — state-derived rating/rates/caps, lender documents/down payment, covenant consent markers, processing lag, scheduled disbursement, and rejection of caller overrides.

> Evidence provenance — audit date 2026-12-29; runtime **not re-probed**. Committed artifact: seed `1`/`2`/`3`, rulesetId `realism_v1`, opening scenario `farm-year-1y`, horizon 365 days. All claims below are `source-verified`.

## Stage verdict

**Fully functional (source-verified) for the live underwriting path.** Every borrowing action is exposed once, phase `M/A/E`, state-derived, and rejects caller economics. Two precision gaps remain: the year-boundary consent window (LM-09) and unvalidated `collateralId` on `request_credit` (LM-12).

## Evidence matrix

| Gate | Item | Source | Evidence |
|---|---|---|---|
| Exposed | `borrow_operating_line` | `finance.ts` order 20, phase `M/A/E`; schema admits `amountCents`, `amount`, `consent` (`schemaWithExtraArgs`) | source-verified |
| Exposed | `request_credit` | `finance-credit.ts` order 21.6, phase `M/A/E`; 7 requestable products only (`equipment_term`, `government_direct`, `government_direct_ownership`, `government_guaranteed`, `storage_facility`, `dealer_financing`, `supplier_credit`); `operating_line`/`emergency_micro` rejected with `VALIDATION_ERROR` and a message naming their own tools | source-verified |
| Exposed | `request_emergency_micro` | `finance.ts` order 21.5, phase `M/A/E`; fallback schema admits `amountCents`/`amount` | source-verified |
| Reachable | all three | no `available()` predicate; `*`-free phase covers the interactive morning/afternoon/evening; read of underwriting works in any phase | source-verified |
| Executed | `borrow_operating_line` | caps at `min(persisted package limit, operatingLine) + pledgedCollateralHeadroom` (`limitCents`/`effectiveLimitCents` checks), then `borrowOperatingLine` posts `cash` Dr / `operating_loan` Cr and advances `finance.debtCents` | source-verified |
| Executed | `request_credit` | `creditDecision` + `creditProductAvailable` + `commercialDenialReason` (working-capital, debt-to-asset, DSCR triggers) → state-derived `downPaymentShare` (storage 15%, equipment 20%), guarantee fee (150 bps via `guaranteePricingCents`) → posts down payment to `structures`/`equipment`, then schedules `credit_disbursement` (`scheduledId` from a monotonic `credit_request_seq`) out to `disbursement.day` | source-verified |
| Executed | `request_emergency_micro` | `emergencyMicroLoanDrawCents` clamps to `EMERGENCY_MICRO_LOAN_CAP_CENTS` (500,000¢), `emergencyMicroDistressReason` gates eligibility, `requestEmergencyMicro` issues a 10-day `EMERG-MICRO-…` term loan at 0 annual bps and records `microInterestChargedThroughDay` | source-verified |
| Effective | rates/caps | `creditRateBps`/`creditRatePct`: operating line prime+spread; `government_direct` = 5.375%; `government_direct_ownership` = 6.25%; `emergency_micro` = 8% per 10 days (≈292%/yr); caps via `CREDIT_PRODUCT_CAPS_CENTS`, `COMMERCIAL_CREDIT_MAX_CENTS`; rating from `creditRatingFromApplications` (default B) | source-verified |
| Effective | caller authority | `request_credit` echoes caller `rating`, `primePct`, tenor/premium days, `cashFlowProjectionFiled`, `farmPlanFiled`, `downPaymentPct`, `guaranteePct`, etc. in `ignoredArgs` and derives every number from state; `borrow_operating_line` accepts only amount+consent; `request_emergency_micro` accepts only amount (clamped) | source-verified |
| Observable | denials | `CREDIT_DENIED` carries `reason`, `enablingTool` (e.g. `clear_supplier_hold`, `file_lender_package`, `request_credit`, `get_credit_status`), `commercialScreen`, `fsaFallbackProduct`; commercial denial markers are persisted for `equipment_term`/`dealer_financing`/`supplier_credit` | source-verified |
| Settled | disbursement | `settleDueCreditDisbursements` (called by `interestAccrualNight`) issues `CREDIT-<product>-<scheduledId>` at the stored rate with `CREDIT_PRODUCT_TERM_DAYS` maturity, records an optional pending pledge, deletes credit funds keys + scheduled row, and writes `CREDIT_DISBURSED` | source-verified |

## Complete trace

1. **`borrow_operating_line`** (`finance.ts` order 20). Validates safe-integer amount; `LOAN_LIMIT_EXCEEDED` when `debt + amount` exceeds the persisted package ceiling (+ collateral headroom) or the nominal line (+ headroom), with `enablingTool:'get_lender_status'`. `borrowOperatingLine` (`finance.ts`) throws outside the line, pre-updates `debtCents`, and posts a balanced `cash`/`operating_loan` ledger entry. `consent:true` records the `lender_consent:new_debt` marker only when the package is complete, there is no open breach, rating ≠ D and no collateral-sale marker; a refused consent writes `COVENANT_NEW_DEBT_MARKER`; a later grant clears it.
2. **`request_credit`** (`finance-credit.ts` order 21.6). Rejects pending duplicate (`DUPLICATE_CREDIT_REQUEST`, one pending disbursement per product), per-year duplicate (`credit_request:<product>:<year>`), non-safe amount. State-derived screening: `ratingRaw = creditRatingFromApplications`, `nav = computeNav`, `debtToAsset = debt/nav`, `workingCapitalRatio = cash/debt`, `dscr = cash/nav`; `commercialDenialReason` and `fsaFallbackProduct` drive the recommendation; `creditDecision` returns `approved`/`reason`/`lagDays`. A denial posts `CREDIT_DENIED` (state changes only by recording the commercial denial marker) with `enablingTool` from `creditDenialEnablingTool`. An approval computes down payment, posts it against `structures`/`equipment` and `cash` (once-keyed `credit_down_payment:<scheduledId>`), optionally pays a guarantee fee (once-keyed `guarantee_fee_paid:<scheduledId>`), stores `credit_<scheduledId>_rateBps`, and appends a `credit_disbursement` scheduled row (refusing cross-year settlement with `LEAD_TIME_EXCEEDS_HORIZON`). Optional `collateralId` is appended via `recordPendingPledge` and is **not validated against a real asset** (LM-12).
3. **`request_emergency_micro`** (`finance.ts` order 21.5). Positive amount → clamped by `emergencyMicroLoanDrawCents`. Rejects an already-open micro loan (`PRECONDITION_FAILED`, `OPEN_EMERGENCY_LOAN`, `enablingTool:'repay_term_loan'`). `emergencyMicroDistressReason` must be non-null (negative cash / negativeCashDays, loan default, mandatory payment failure, insolvent days, or at-limit with <10% cash); otherwise `NOT_ELIGIBLE` with `enablingTool:'get_insolvency_status'` and no state change. `requestEmergencyMicro` (`finance.ts`) creates `EMERG-MICRO-<year>-<day>-<seq>` (id-uniqueness loop over existing loans and repaid keys), due in 10 days (rolling the year where needed), sets `microInterestChargedThroughDay` to the draw day, and records a cross-year notice when applicable.
4. **Night issuance.** `interestAccrualNight` (`lending-night.ts`) calls `settleDueCreditDisbursements` after accruals and term-loan service. The scheduled row's `amountCents` is the approved principal net of equity (never the guarantee fee); the loan's maturity is `abs(disbursement day) + CREDIT_PRODUCT_TERM_DAYS[product]`. Invariants (`invariants.ts` `assertLedger`) require `ledger.term_loan == Σ termLoans.balanceCents` and `debtCents == operating_loan + accrued_interest`.
5. **Covenant consent marker.** `borrow_operating_line` is the only writer of `COVENANT_NEW_DEBT_MARKER`; `covenantsNight` clears `lender_consent:new_debt` on the first Night whose `clock.day === 1` (i.e. the first Night of the new crop year, leaving the morning/afternoon/evening of day 1 still seeing last year's consent — LM-09).

## Findings surfaced

- **LM-12 (Low)** — `request_credit` records a pending pledge for an unresolved `collateralId`.
- **LM-09 (Low)** — prior-year consent survives into day-1 interactive phases of the new year.
- **V34-01 closed (re-verified)** — caller rating/prime/amount overrides do not alter live underwriting; they are echoed in `ignoredArgs`.

