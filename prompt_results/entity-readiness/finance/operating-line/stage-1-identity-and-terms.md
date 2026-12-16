# Stage 1 — Identity and terms (operating line)

Verdict: **Partially functional**. Evidence class: **source-verified**.

## Evidence matrix

| Gate | Evidence | Result |
|---|---|---|
| Exposed | `borrow_operating_line` registered once at order 20, domain `finance`, phase `M/A/E`, in `src/farmbench/tools/registry/finance.ts#financeToolEntries` | Pass |
| Schema | `schemaWithExtraArgs('borrow_operating_line', 'finance', { consent: { type: 'boolean' } })`; `amountCents` comes from the finance fallback key table | Pass |
| Terms derived, not caller-supplied | Rate is computed in `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight` from `DEFAULT_PRIME_PCT` (8.0), `creditRateSpreadPct(rating)`, `lender_spread_step_up_pts`, `lenderLineSpreadPts` and `lenderStandingTermFactor` | Pass |
| Caller rate rejected | No rate/price/premium argument is read by the handler; `consent` is the only extra argument | Pass |
| Status readout | `get_credit_status` (order 27, phase `*`) publishes `primePct`, `operatingLine.tierCapCents`, `operatingLine.persistedLineLimitCents`, `operatingLine.rolloverDay`, `lenderStandingScore`, `lenderStandingFactor`, `termLoans`, `defaultedLoanId` | Partial |

## Trace

- Public tool/action: `borrow_operating_line` (`borrow`), `repay_operating_line` (`repay`), `get_credit_status` (`get_credit`).
- Registration/availability: no `available` predicate on the entry, so it is advertised in every morning/afternoon/evening window; `get_credit_status` is `*`.
- Handler → engine: `src/farmbench/tools/registry/finance.ts` invoke → `src/farmbench/engine/finance.ts#borrowOperatingLine`.
- Persisted state: `finance.debtCents`, ledger accounts `operating_loan`, `accrued_interest`, `cash`.
- Exact symbols: `DEFAULT_PRIME_PCT`, `EMERGENCY_MICRO_LOAN_CAP_CENTS` (`src/farmbench/engine/credit.ts`), `OPERATING_LINE_DUE_DAY = 275` (`src/farmbench/engine/lender.ts`).

## Findings

- **Medium (OL-A)**: `get_credit_status` returns `rateBps: creditRateBps(authoritativeProduct, …)` where `authoritativeProduct` is `equipment_term` (or `government_direct` after a denial). The operating line is charged at `prime + (spread + step-ups) × standingFactor` in `interestAccrualNight`. An agent reading `rateBps` sees an unrelated product's rate; the line's own rate is not published anywhere in the `operatingLine` block. Fix: add `operatingLine.rateBps` computed with the same formula as `interestAccrualNight`, and label the existing field `authoritativeProductRateBps`.
- `EMERGENCY_MICRO_LOAN_CAP_CENTS` is an emergency-micro term, not an operating-line term; its presence in this prompt's identity list is a prompt-side conflation (Low, documentation only).
