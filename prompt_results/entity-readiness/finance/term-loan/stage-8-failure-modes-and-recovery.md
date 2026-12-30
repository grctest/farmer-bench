# Stage 8 — Failure modes and recovery

## Scope

Enumerate insufficient cash, ineligible collateral, a missed notice, a covenant breach, a
caller-forged price, a duplicate settlement and a blocked sale. Verify each rejection is
specific, non-destructive and recoverable without minting cash.

## Matrix

| Failure | Tool / trigger | Code | State effect | Recovery |
|---|---|---|---|---|
| Bad product / non-integer / non-positive amount | `request_credit` | `VALIDATION_ERROR` | none | pass a valid requestable product and integer cents |
| Duplicate pending disbursement | `hasPendingCreditDisbursement` | `DUPLICATE_CREDIT_REQUEST` | none | wait for or inspect the scheduled item (`get_credit_status`) |
| Second request in the year | `credit_request:<product>:<year>` | `DUPLICATE_CREDIT_REQUEST` | none | next crop year |
| Ineligible rating `D` / storage / supplier hold / government gate | `creditProductAvailable` / `creditDecision` | `CREDIT_DENIED` with reason `NO_NEW_CREDIT`, `RATING_TOO_LOW`, `NEW_STORAGE_REQUIRED`, `SUPPLIER_HOLD`, `COMMERCIAL_DENIAL_REQUIRED`, `NO_COMMERCIAL_DENIAL`, `FILING_REQUIRED` | commercial denials write `commercial_denial:<product>` (intentional) | satisfy the named prerequisite |
| Insufficient cash for down payment / guarantee fee | `request_credit` | `INSUFFICIENT_FUNDS` with `requiredCents`/`shortfallCents`/`enablingTool: borrow_operating_line` | **returns original state** (feeLedger is discarded) | fund cash first |
| Disbursement beyond horizon | `LEAD_TIME_EXCEEDS_HORIZON` | none (resolved TL-04) | apply earlier in the year |
| Repayment more than cash / unknown loan | `repay_term_loan` | `INSUFFICIENT_FUNDS` / `UNKNOWN_LOAN` / `ALREADY_CLOSED` | none | `borrow_operating_line`; check `get_credit_status` |
| Missed maturity | `serviceDueTermLoans` (Night) | `recordLoanDefaultConsequences` + `defaultedLoanId` + `term_loan_default_settled:<id>` | rating +1 tier, lender score −25, loan quarantined; `bankruptcyReason` = `loan_default` | repay before the Night on the due day; after default the run is terminal |
| Covenant breach | `checkLenderCovenants` at day 306 | `COVENANT_WAIVER` (waiver fee + day-313 cure) → `COVENANT_DEFAULT` if uncured | waiver fee balance post; rating/reputation on default | cure before the cure day (only if the check runs — `TL-08`) |
| Caller-forged rate / prime / tenor / filing flag | `request_credit`, `get_credit_status` | keys echoed in `ignoredArgs`; `whatIf` is read-only | none | none needed |
| Duplicate settlement | `settleDueCreditDisbursements` removes the scheduled item; `termLoanRepaidKey`; `term_loan_default_settled` | one loan per id (`issueTermLoan` dedupe) | `offset` | `get_credit_status` |
| Blocked sale of pledged collateral | `lienSaleGuard` / `lienSaleStatusForLot` at sale outlets | `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool: pay_off_lien` → `release_lien` | none | `pay_off_lien` then `release_lien` |

The down-payment/guarantee shortfall path is non-destructive: the handler builds
`feeLedger` locally before returning the untouched `state` on refusal, so no partial
post survives.

## Specific defects

- **TL-14 (Medium) — defaulted-loan refinance escape.** `refinance_loan`
  (`src/farmbench/tools/registry/finance.ts#financeToolEntries`) refuses only when
  `state.finance.defaultedLoanId === loan.id`. `serviceDueTermLoans` records every
  default in `funds['term_loan_default_settled:<loanId>']` but sets `defaultedLoanId`
  only for the first one. With two loans defaulting on the same Night (possible because
  the loop continues after a default), the second can be refinanced by the handler,
  replacing it with a new maturity and escaping the quarantine forever while
  `termLoanDefaultSettled` still marks it. Fix: replace the check with
  `termLoanDefaultSettled(state, loan.id)` (export that helper from `finance.ts`) and
  return `VALIDATION_ERROR` with the same wording.
  Regression: positive — construct two loans, default both on the same Night, assert
  `refinance_loan` on the second returns `VALIDATION_ERROR` with unchanged state;
  negative — a non-defaulted loan still refinances with `OK`.

- **TL-15 (Low) — repayment split always reports principal.** `settleDueCreditDisbursements`
  calls `issueTermLoan` without setting `principalCents`, and `issueTermLoan` has no
  parameter for it; `repayTermLoan` falls back to `principalCents ?? balanceCents`, so
  every cent of every repayment on a credit-product loan is reported as principal and
  `interestPortionCents` is 0. The interest/principal split therefore cannot distinguish
  capitalised interest from principal.
  Fix: add `principalCents?: number` to the `issueTermLoan` argument or set it in
  `settleDueCreditDisbursements` (initial balance), and carry it through `refinance_loan`
  with the capitalised fee counted as interest.
  Regression: positive — after one accrual night, a full repayment reports
  `interestPortionCents` equal to the accrued interest; negative — a fresh loan whose
  `principalCents` is set still reports its principal correctly.

## Complete trace

| Element | Detail |
|---|---|
| Public tools | `request_credit`, `repay_term_loan`, `refinance_loan`, `release_lien`, `pay_off_lien` |
| Handler | inline handlers; `creditAliasInvoke` for aliases |
| Engine mutation | `postLedgerEntry`, `issueTermLoan`, `repayTermLoan`, `recordLoanDefaultConsequences` |
| Night | `serviceDueTermLoans`, `checkLenderCovenants` |
| Persisted state | `programsState.applications/funds`, `finance.termLoans`, `defaultedLoanId` |
| Observation / alert | notice-to-tool map routes each notice code; `get_lender_status` |
| Ledger / NAV | every mutation is a balanced posting or a pure marker; no mint |
| Evidence class | source-verified |

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | failure codes and enabling tools in handlers |
| Reachable | pass | each refusal is reachable from a standard state |
| Executed | pass (source) | guards run before state mutation except the intentional denial marker |
| Effective | pass | specific codes, non-destructive on refusal; `TL-14` is the one escape |
| Observable | partial | codes are specific; `repay_term_loan` split is wrong (`TL-15`) |
| Settled / durable | pass | `termLoanRepaidKey`, `term_loan_default_settled`, id dedupe |
| Repeatable | pass | refusals leave state fit for retry |

## What this stage cannot claim

No failure path was executed; all codes and state effects are read from source.
