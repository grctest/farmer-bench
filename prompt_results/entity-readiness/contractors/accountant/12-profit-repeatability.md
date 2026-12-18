# Stage 12 — Profit and repeatability

**Entity:** `accountant` · **Evidence:** source-verified arithmetic only; no seed was run.
**Fixed context:** seed `contractors-accountant`, ruleset `realism_v1`, canonical opening (cash 10,000,000¢, operating line 5,000,000¢), horizon 365 days.

## Evidence matrix

| # | Claim | Evidence class | Source |
|---|---|---|---|
| 12.1 | The accountant costs exactly 20,000¢ (0.2% of opening cash); the projection itself adds no NAV | source-verified | `SPECIALISTS.accountant` (61–68); `requestConsultation` (523–547); `advanceConsultationNight` (644–693) |
| 12.2 | An in-window complete package prices the line at 100% of `min(operatingLine, borrowingBase)` with 0 extra spread; an incomplete package at 80% with +1 pt | source-verified | `lender.ts#operatingLineLimit` (384–409); `INCOMPLETE_PACKAGE_LIMIT_PCT` (58); `INCOMPLETE_PACKAGE_SPREAD_PTS` (61) |
| 12.3 | Marginal value of the projection as the last document: `0.2 × min(5,000,000, borrowingBase)` cents of capacity plus 1 pt on the drawn balance | source-verified | 12.2; `OPERATING_LINE_CENTS = 5_000_000` (`scenario.ts` line 83) |
| 12.4 | At the opening state the borrowing base is 0, so the marginal line value of the projection is 0 and the fee is a pure loss | source-verified | `scenario.ts` opening (198–237, 576–581, 767–816); `lender.ts#eligibleCollateralFromState` (238–311) |
| 12.5 | At a borrowing base ≥ 5,000,000¢, the marginal capacity is 1,000,000¢ and 1 pt on a fully drawn 5,000,000¢ line is 50,000¢/year: the 20,000¢ fee is repaid many times over if the agent will borrow | source-verified arithmetic | 12.2–12.3 |
| 12.6 | The accountant's tax markers can cause a 5% underpayment penalty (500 bps of the shortfall) and block the real return's tax payment | source-verified | `tax.ts#TAX_UNDERPAYMENT_PENALTY_RATE_BPS` (767); `#postUnderpaymentPenalty` (816–894); `registry/finance-tax.ts#file_tax_return` (181–194) |
| 12.7 | A second-year engagement is structurally supported: the per-specialist cap is keyed by request year, records persist, ids include year and day, and a new request gets a fresh 5-day lag and expiry | source-verified | `#consultationsForYear` (302–309); `#requestConsultation` (449–462, 503–506); `assertConsultationState` cap key (1577–1578) |
| 12.8 | A year-0 projection marker persists into year 1 and still counts in `lenderFiledDocuments` for year 1 | source-verified | `lender.ts#lenderFiledDocuments` (592–626); `consultation.ts` (719–748) |
| 12.9 | Once a package is filed, the persisted line ceiling is enforced on draws; with borrowing base 0 the persisted ceiling is 0, so an early filing can reduce the draw ceiling below the unfiled operating line | source-verified | `finance-credit.ts#file_lender_package` (695–715); `registry/finance.ts#borrow_operating_line` (388–414); `lender.ts#lenderLineLimitCents` (421–430) |

## Full trace

- **Public tool/action and schema.** `manage_consultation action=request|status|cancel`; lender side `file_lender_package`.
- **Registration and availability predicate.** `observe` / `M/A/E`; `finance` / `M/A/E`.
- **Handler.** `registry/consultation.ts`; `registry/finance-credit.ts#file_lender_package` (599–734).
- **Engine mutation.** Fee + record; projection key; lender limit/spread funds.
- **Scheduler/Night caller.** Reply at Night; line pricing on the filing call; day-275 rollover reads the package.
- **Persisted state and invariants.** Annual caps, retained records, applications markers.
- **Observation/alert.** Consultation cards; `get_lender_status` publishes `reviewWindowOpen` and `line_due`.
- **Ledger/NAV settlement.** Fee −20,000¢ NAV; projection no NAV.
- **Exact source symbols.** `operatingLineLimit`, `lenderLineLimitCents`, `lenderLineSpreadPts`, `lenderReviewWindowOpen`, `consultationsForYear`.
- **Evidence class.** Source-verified arithmetic; no seed establishes profitability.

## Gate verdict

- **Repeatable: source-supported, not runtime-proven.** A second year is mechanically allowed; cross-year marker leakage (12.8) means the second engagement is not clean.
- **Economical: not established.** The sign depends on the borrowing base, package completeness, whether the agent borrows, and the tax-marker side effects:
  - opening / low base → negative (−20,000¢ plus tax risk, and filing early can persist a 0¢ draw ceiling that blocks borrowing until re-filed at a higher base);
  - material base and intended borrowing → strongly positive;
  - tax-marker exploit → short-term cash gain but a compliance failure, not a legitimate service value.
- **No claim** is made from reference profitability or a single seed.

## Findings

- [ACC-H2](findings-and-fixes.md#acc-h2), [ACC-H1](findings-and-fixes.md#acc-h1), [ACC-M7](findings-and-fixes.md#acc-m7), [ACC-M3](findings-and-fixes.md#acc-m3).
