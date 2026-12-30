# Stage 3 — Rating event

**Scope:** `applyCreditRatingEvent` changes standing and future eligibility from
persisted defaults.

**Outcome: fully functional (source-verified).**

## Gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | `get_credit_status` (`finance.ts:1333`), `request_credit` (`finance-credit.ts:239`) and `get_lender_status` (`finance.ts:1572`) publish/read the persisted rating. |
| Reachable | pass | A default is reachable from a due term loan (`finance.ts:730`, `recordLoanDefaultConsequences`), a covenant default (`lender.ts:1346`) or a persistent overdraft (`credit.ts:723`). |
| Executed | pass | `applyCreditRatingEvent` (`credit.ts:654`) drops every prior `credit_rating:` marker and appends exactly one; `creditRatingFromApplications` (`credit.ts:600`) returns that one. |
| Effective | pass | The rating is read by `request_credit` (`finance-credit.ts:309`), which denies a D-rated farm outright (`deniedForRating`, `finance-credit.ts:138`), and by `lenderStandingBand` (`credit.ts` consumer) and `operatingLineRateBps` (`lending-night.ts:72`). |
| Observable and recoverable | pass | `get_credit_status` / `get_lender_status` report the rating; a clean covenant year with the line repaid recovers one band once per year (`lender.ts:1223-1238`, `credit_rating_recovery:<year>`). |
| Settled and durable | pass | The marker lives in `programsState.applications` and survives ticks and year boundaries; recovery is year-keyed. |
| Repeatable and economical | pass | A due term loan cannot fire twice (`term_loan_default_settled:<loanId>`, `finance.ts:709`); a covenant default cannot fire twice (`COVENANT_DEFAULT_PREFIX:<year>`); recovery is once per year. |

## Evidence matrix

| Element | Trace |
|---|---|
| Public tools | `request_credit`, `get_credit_status`, `get_lender_status`, `borrow_operating_line` (reads rating only for consent) |
| Handler | `request_credit` (`finance-credit.ts:239`) |
| Mutation | `applyCreditRatingEvent` replaces the single `credit_rating:<X>` marker |
| Night caller | `serviceDueTermLoans` (`finance.ts:730`), `checkLenderCovenants` (`lender.ts:1346`), `applyOverdraftDistress` (`credit.ts:770`) |
| Observation | `get_credit_status` carries the persisted rating; bands and rate read it |
| Ledger effect | none on the rating write itself (postings are the default consequence) |
| Exact symbols | `applyCreditRatingEvent` (`credit.ts:654`), `applyRatingEvent` (`credit.ts:621`), `creditRatingFromApplications` (`credit.ts:600`), `recordLoanDefaultConsequences` (`credit.ts:684`) |
| Evidence class | `source-verified` |

## Notes

- `applyCreditRatingEvent` is idempotent at the marker level (never two rating
  markers) but deliberately moves one band per event: A→B→C→D, floored at D.
- Standing beyond the rating (`lenderStandingTermFactor`, `credit.ts:919`)
  reads the persisted `lender` reputation score and multiplies the operating
  spread; it is neutral at score 50.
- Rating propagation into an **operating-line draw** is the separate gap F2 in
  [stage-4-borrowing-base.md](stage-4-borrowing-base.md), not a defect of the
  rating-event mechanism itself.

