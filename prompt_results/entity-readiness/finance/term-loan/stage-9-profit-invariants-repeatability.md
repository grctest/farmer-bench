# Stage 9 — Profit, invariants and repeatability (term loan)

Verdict: **Technical support partially functional; economics Not verifiable**. Claims are **source-verified**; no runtime probe, no tests run.

## Evidence matrix

| Gate | Evidence | Result |
|---|---|---|
| Cash/ledger posted once | `postLedgerEntry` (`ledger.ts:150`) validates entries, requires balanced debits/credits, enforces once-key and closed-period watermark, appends monotonic `POST-` id. | Pass |
| Receivables/NAV survive tick | `runTick` (`tick.ts:83`) runs systems in canonical order, always `assertSummaryInvariants`, full `assertStateInvariants` unless disabled; `computeNav` (`scoring.ts:829`) counts term-loan debt as a liability and excludes land mortgages already in obligations. | Pass |
| Ledger/loan equality invariant | `assertFinance` (`invariants.ts:1262-1270`) requires `accountBalanceCents(ledger,'term_loan') === sum(termLoans.balanceCents)`; per-loan field bounds (`:1275-1289`). | Pass |
| Default memory durable | `defaultedLoanId` must name a live loan (`invariants.ts:1292`); `term_loan_default_settled:<id>` funds marker and `credit_rating:*` application markers persist across ticks and save/load. | Pass |
| Year-boundary persistence | `issueTermLoan` requires due year ≥ current and due day after today when in the current year (`finance.ts:445-451`); `serviceDueTermLoans` only services dues on/before the clock (`:653-659`); `creditYearAndDay`/`creditAbsoluteDay` (`credit.ts:940/:1026`) use 365-day algebra. A second season sees the persisted loan/standing because state is carried forward. | Pass |
| Scoring includes liability | `NavBreakdown` `termLoanDebt` (`scoring.ts:104`, `:874`), `NAV_BUCKET_BASES.termLoanDebt = 'par'` (`:149`), `debt = finance.debtCents + termLoanDebt` (`:834`); `reconcileNavBreakdown` keeps parts summing to whole. | Pass |
| Repeatability / guard paths | `ALREADY_CLOSED`, `ALREADY_REFINANCED`, `DUPLICATE_FINANCING`, `term_loan_default_settled`, `issueTermLoan` id guard; emergency micro one-open-loan guard (`finance.ts:567-582`). | Pass |
| 365-day fixed-seed run reaches terminal state | Not re-probed (no authorized dispatcher probe, no tests). No entity-specific seed-1 interest/settlement artifact exists (prompt caveat TL-05). | **Not verifiable** |
| Economic viability | No fixed-seed cash-flow reconciliation was run. Source shows all cash flows are posted, but profitability cannot be established from source alone. | **Not verifiable** |

## Technical vs economic result

- **Technical support**: Partially functional. The full state/settlement chain is source-verified live; the open gaps are the Finding IDs in `findings-and-fixes.md` (schema parity, collateral validation, silent Night effects). None of them blocks the core loop outright.
- **Economics**: Not verifiable. A 365-day reconciliation of term-loan cash flows, guarantee fees, interest accrual, servicing and final settlement was not run; neither generic reference profitability nor a single seed would establish entity profitability.

## Complete trace

- **Public tool / action / schema**: see Stages 1–8; no additional profit tool specific to term loans.
- **Registration and availability predicate**: N/A beyond prior stages.
- **Handler / engine mutation**: `finance.ts#issueTermLoan/#accrueTermLoanInterest/#serviceDueTermLoans/#repayTermLoan/#settleDueCreditDisbursements`, `credit.ts`, `lender.ts`, `reputation.ts`.
- **Scheduler/Night caller**: `finance-system.ts#createFinanceSystem` → `lending-night.ts#interestAccrualNight/#covenantsNight`; `tick.ts#runTick`.
- **Persisted state and invariants**: `state.finance.termLoans`, ledger, `programsState`, `reputation`; `assertStateInvariants`.
- **Observation/alert**: `get_credit_status`, `get_lender_status`, `buildObservation`.
- **Ledger/NAV settlement**: `ledger.ts#postLedgerEntry`, `scoring.ts#computeNav`, `season/attempt.ts#terminalSettlementPosting` (forced basis only).
- **Evidence class**: **source-verified** for all structural claims; **no runtime-probed** evidence.

No new finding at this stage; TL-05 remains a caveat, not a defect.
