# Term loan — Stages 4–6: Nightly life/deadlines, cross-instrument gates, reputation

Overall for this group: **Partially functional**. Accrual and covenant/lien gates are live; the due-date default path is not terminal or idempotent.

## Evidence matrix

| Stage | Public tool / schema | Registration & availability | Handler | Engine mutation | Night caller | Persisted state & invariants | Observation | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 4 Nightly life/deadlines | none direct; `get_lender_status` lists loans | Night tail | `serviceDueTermLoans` | pays due loan from cash, drawing the operating line first (`finance.ts:615-629`); on shortfall records default and returns (`630-636`); otherwise posts term_loan debit / cash credit and removes the loan (`637-664`) | `lending-night.ts:102` | `defaultedLoanId` set; loan **stays** in `termLoans` on default | `defaultedLoanId` published (`finance.ts:1472`); `LOAN_DEFAULT` in `bankruptcyReason` (`credit.ts:147`) | balanced; terminal accrual reads `defaultedLoanId` (`scoring.ts:1517`) | `finance.ts:596-667`, `credit.ts:540-550` | source-verified |
| 5 Cross-instrument gates | `pledge_collateral`/`release_lien`/`pay_off_lien`; covenant check | `finance-credit.ts:747,863,955` | registry + `checkLenderCovenants` | covenants evaluated at day 306 (`lender.ts:972-1071`); pledged collateral blocked from sale (`lender.ts:815-825`) | `covenantsNight` (`lending-night.ts:178`) | breach/waiver/cure markers; `line_frozen` markers | `SALE_REQUIRES_LIEN_RELEASE`, `nextCovenantCheckDay` | waiver fee posted | `lender.ts:90-98,540-558,815,972` | source-verified |
| 6 Reputation/standing | `get_lender_status` band | derived from persisted score | `recordLoanDefaultConsequences` | standing factor applied at issue (`finance.ts:436-445`) and at line accrual; default drops rating + reputation (`credit.ts:540-550`) | issue/accrual | `LENDER_REPUTATION_KEY` (`reputation.ts:80`) | band published (`lender.ts:1167`) | no NAV value | `reputation.ts:109-129,266-278` | source-verified |

## Trace
- **Deadline:** each loan carries `dueYearIndex`/`dueDay`; servicing runs every Night and only acts when due (`finance.ts:607-614`).
- **Gates:** lien release requires a payoff artifact; covenants are re-checked at day 306 and can step up the line rate or default an uncured breach (`lender.ts:972-1079`).
- **Standing:** better lender standing lowers the issued rate; a default is remembered in both the rating seam and the reputation graph.
- **Not verified:** runtime solvency across a season; whether the defaulted loan is ever removed by another path (none was found by `rg defaultedLoanId`).
