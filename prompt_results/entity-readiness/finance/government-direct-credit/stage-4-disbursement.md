# Stage 4 — Disbursement (government direct credit)

Verdict: **Partially functional**. Evidence class: **source-verified** (no runtime probe).

An approved request schedules exactly one `credit_disbursement` with a unique persisted id and the decision's published lag; the Night lending tail issues one term loan with a balanced cash/liability posting. The documented 14-day fallback, however, schedules nothing, and the guarantee cap is truncated.

## Gate levels

- **Exposed** — Pass: `request_credit` (order 21.6, phase `M/A/E`).
- **Reachable / Executed** — Pass for approved `government_direct`: `creditDecision` returns `approved: true` with `lagDays = creditProcessingLagDays('government_direct', rating)` (30/45/60) (`credit.ts:432-437`, `:332-345`). Handler rejects a disbursement that would settle past crop-year day 365 before posting any guarantee fee (`finance-credit.ts:383-410`) — the OL-04 guard, resolved.
- **Effective** — Partial: cap truncated (GOV-24-04); `creditProductAvailable` off the live path (GOV-24-05 in stage 5).
- **Observable / Recoverable** — Partial: published lag from the status tool can differ from the decision lag (GOV-24-05).
- **Settled / Durable** — Pass: `settleDueCreditDisbursements` filters on `(dueYearIndex ?? clock.yearIndex) === clock.yearIndex && dueDay === clock.day`, issues `CREDIT-<product>-<scheduledId>` via `issueTermLoan`, removes the scheduled item and posts `NOTICE-CREDIT-DISBURSED` (`finance.ts:960-1044`). `issueTermLoan` rejects duplicate ids (`finance.ts:455`). `computeNav` counts non-mortgage term-loan balances (`scoring.ts:829-834`).
- **Repeatable / Economical** — Partial: one pending disbursement per product (resolved GOV-01), but a post-settlement re-application is not blocked (GOV-24-08).

## Complete trace

| Layer | Value | Exact source symbol | Evidence |
|---|---|---|---|
| Public tool | `request_credit` | `finance-credit.ts#request_credit` (`:174`) | source-verified |
| Handler | Horizon guard → guarantee fee → unique `CRD-<year>-<day>-<sequence>` id → `credit_…_rateBps` funds key → scheduled item | `finance-credit.ts#request_credit` `:380-595` | source-verified |
| Engine mutation | `CREDIT_DISBURSEMENT_KIND`, `CREDIT_LOAN_PREFIX`, `CREDIT_PRODUCT_TERM_DAYS`, `creditYearAndDay` | `credit.ts#CREDIT_DISBURSEMENT_KIND` (`:831`), `#CREDIT_LOAN_PREFIX` (`:834`), `#CREDIT_PRODUCT_TERM_DAYS` (`:817`), `#creditYearAndDay` (`:1026`) | source-verified |
| Night caller | `interestAccrualNight` → `settleDueCreditDisbursements`; composed in `createFinanceSystem` | `lending-night.ts#interestAccrualNight` (`:63`, call `:90`), `finance-system.ts#createFinanceSystem` (`:130`, calls `:182-192`) | source-verified |
| Observation | Response reports `scheduledId`, `lagDays`, `disbursementYearIndex/Day`, `loanId`; `get_credit_status` reports `processingLagDays` | `finance-credit.ts#request_credit` `:547-594`; `finance.ts#get_credit_status` `:1399-1445` | source-verified |
| Ledger effect | `issueTermLoan` debits `cash`, credits `term_loan`; guarantee fee (guaranteed product only) debits `professional_fees`, credits `cash`, once per `guarantee_fee_paid:<id>` | `finance.ts#issueTermLoan` (`:435`, postings `:476-493`); `finance-credit.ts#request_credit` `:449-489` | source-verified |

## Evidence matrix

| Gate | Evidence | Result |
|---|---|---|
| One disbursement per product (pending) | `hasPendingCreditDisbursement` → `DUPLICATE_CREDIT_REQUEST` (`finance-credit.ts:209-227`) | Pass |
| Unique id | `uniqueId('CRD-<year>-<day>-<sequence>', state.scheduled)` with persisted `credit_request_seq` (`finance-credit.ts:435-448`) | Pass |
| Documented lag | `decision.lagDays` from `creditProcessingLagDays`; due day = `creditAbsoluteDay + lag` (`finance-credit.ts:380-382`) | Pass for approved direct |
| 14-day fallback disbursement | three `government_direct` refusals return `product:'government_guaranteed', lagDays:14, approved:false`; denial data sets `fallbackDisbursementScheduled:false` | **Gap (GOV-24-02)** |
| Horizon guard before fee | `LEAD_TIME_EXCEEDS_HORIZON` returned at `:383-410`, before fee at `:449` | Pass (OL-04 resolved) |
| One cash posting and debt record | `settleDueCreditDisbursements` → `issueTermLoan`, one loan per scheduled item | Pass |
| Guarantee fee once | `guarantee_fee_paid:<scheduledIdBase>` marker (`finance-credit.ts:449,453,496`) | Pass |
| Debt persists / NAV reconciles | term loan stays in `state.finance.termLoans`; NAV adds `termLoanDebt` (`scoring.ts:829-834`) | Pass |
| Status lag matches decision lag | `get_credit_status` uses `creditProcessingLagDays`, not `decision.lagDays` | **Gap (GOV-24-05)** |
| Effective cap matches calibrated cap | `approvedAmountCents` min with `COMMERCIAL_CREDIT_MAX_CENTS` | **Gap (GOV-24-04)** |

## Findings

- **GOV-24-02 (Medium)** — advisory fallback schedules no disbursement.
- **GOV-24-04 (Medium)** — calibrated guarantee cap truncated.
- **GOV-24-05 (Low)** — status lag readout can disagree with decision lag.
- **GOV-24-08 (Low)** — post-settlement re-application not blocked.

## Resolved since prior audit

- GOV-01 duplicate pending disbursement (`hasPendingCreditDisbursement`) — present, closed, not re-reported.
- OL-04 horizon guard before guarantee fee — present, closed, not re-reported as a past-horizon posting.
- GOV-04 "lag can exceed 365" cross-check: all published processing lags are ≤75 days (`credit.ts#BASE_LAG_DAYS`); terms can exceed 365 (`CREDIT_PRODUCT_TERM_DAYS` 2555/3650) but those are debt horizons, not disbursement lags. Cross-year settlement is refused by the crop-year guard. Not an open defect.
