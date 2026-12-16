# Stage 8 — Failure modes and recovery (operating line)

Verdict: **Partially functional**. Evidence class: **source-verified**.

## Evidence matrix

| Failure | Behavior | Result |
|---|---|---|
| Draw above line/package limit | `LOAN_LIMIT_EXCEEDED` with `limitCents`, `collateralHeadroomCents`, `outstandingCents`, `enablingTool: get_lender_status`; state unchanged | Pass |
| Invalid/fractional amount | `VALIDATION_ERROR` or `INVALID_AMOUNT`; state unchanged | Pass |
| Duplicate credit disbursement | `request_credit` wrapper returns `DUPLICATE_FINANCING` with pending ids and `enablingTool: get_credit_status` | Pass |
| Missed rollover package | Line frozen at current debt + `OPERATING_LINE_FROZEN` notice; repay from sales | Pass |
| Covenant breach | Waiver fee, spread step-up, cure window (`CURE_WINDOW_DAYS = 7`), then `COVENANT_DEFAULT` + lender default consequences | Pass (intent) |
| Blocked sale | `SALE_REQUIRES_LIEN_RELEASE` with `pay_off_lien`/`release_lien` | Pass |
| Repay with no cash/debt | `repay_operating_line` returns `OK` with `paidCents: 0` | **Fail (OL-D)** |
| Covenant marker lifetime | `new_debt_without_consent` is written permanently by `withCovenantMarker` and never cleared or year-scoped | **Fail (OL-C)** |
| Auto-draw under covenant | Night sweep in `interestAccrualNight` calls `borrowOperatingLine` without any covenant marker | **Fail (OL-E)** |

## Trace

- Rejections: `src/farmbench/tools/registry/finance.ts#financeToolEntries` (`borrow_operating_line`, `repay_operating_line`).
- Covenant marker writer: `src/farmbench/engine/credit.ts#withCovenantMarker`; reader `src/farmbench/engine/lender.ts#covenantInputsFromState` (`newDebtWithoutConsent: applications.includes('new_debt_without_consent')`).
- Default consequences: `#recordLoanDefaultConsequences` → `#recordDefaultReputation`.

## Findings

- **High (OL-C)**: a single unconsented draw permanently trips `no_new_debt` in every later covenant check (the marker is not year-scoped and no path removes it), producing repeated waiver fees, spread step-ups and eventual default even after the line is repaid. Fix: year-scope the marker (or clear it on full line payoff / recorded consent) and add a regression that a repaid line passes the next year's covenant.
- **Medium (OL-D)**: `repay_operating_line` reports `OK` when there is no debt or no cash, with `paidCents: 0`; an agent can believe a payment occurred. Fix: return `NOTHING_TO_REPAY`/`INSUFFICIENT_FUNDS` with the shortfall.
- **Medium (OL-E)**: the automatic negative-cash draw does not set the new-debt marker, so an agent can obtain line debt without consent by spending cash negative; the overdraft distress fee (once per year after `OVERDRAFT_DISTRESS_DAYS`) is the only counterweight. Fix: either mark the automatic draw or document and test that it is exempt.
