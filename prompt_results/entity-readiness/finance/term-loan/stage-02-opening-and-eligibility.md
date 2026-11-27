# Stage 2 — Opening and eligibility (`term loan`)

**Stage verdict: Partially functional (source-verified; TL-03, TL-04).**

| Gate | Evidence |
|---|---|
| Tools | `request_credit`, `file_lender_package`, `pledge_collateral`, `refinance_loan`. |
| Schema | Generated closed schemas with `amountCents`, `product`, `collateralId`, `loanId`, `rating`, `primePct`. |
| Handler | `request_credit` enforces product whitelist, positive safe-integer requested amount (`finance-credit.ts:163-175`), cap, underwriting decision, guarantee fee posting, pending pledge, unique scheduled id, scheduled disbursement (`:219-480`). |
| Engine | `creditDecision` gates commercial vs government products, rating and filing prerequisites (`credit.ts:215-273`); `creditProductAvailable` (`:597+`); `issueTermLoan` rejects invalid/duplicate terms (`finance.ts:374-392`). |
| Scheduler/Night | Disbursement at `day + lagDays` (up to 60, `credit.ts:162-175`) — no horizon guard (TL-04). |
| State/invariants | `uniqueId` for scheduled item; ledger fee posting idempotent via marker; `assertStateInvariants` checks debt consistency. |
| Observation/alert | `CREDIT_DENIED` with `commercialScreen`, `fsaFallbackProduct`, `borrowingBaseCents` (`finance-credit.ts:292-305`). |
| Ledger/NAV | Guarantee fee debits `professional_fees`, credits `cash` (`:360-376`); rejected opening posts nothing. |
| Symbols | `finance-credit.ts#request_credit`; `credit.ts#creditDecision/#creditProductAvailable`; `finance.ts#issueTermLoan`. |

**Evidence matrix:** eligibility gates and single posting — source-verified. Fractional amount: `request_credit` itself validates safe integer (`:166-175`), so TL-03 applies to `borrow_operating_line`/other finance tools rather than `request_credit`; recorded here for the shared finance surface. Horizon gap: source-verified (TL-04).

**Findings:** TL-04; TL-03 shared-surface. **Regressions:** positive — approved request schedules one disbursement with engine-derived rate; negative — day-360 request with 60-day lag is refused with no fee posting.
