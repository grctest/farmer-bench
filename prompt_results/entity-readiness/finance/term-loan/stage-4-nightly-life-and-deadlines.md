# Stage 4 — Nightly life and deadlines

## Scope

Verify the instrument's nightly or annual lifecycle (accrual, margin, premium decay,
notice and payment days) runs in `src/farmbench/engine/finance/` or the relevant system,
with a specific deadline and a non-destructive missed-deadline path.

## Night wiring

`createFinanceSystem` (`src/farmbench/engine/finance-system.ts`) orders the Night
passes; the lending tail runs `interestAccrualNight`, `settlementSweepsNight`,
`covenantsNight`. Within `interestAccrualNight`
(`src/farmbench/engine/finance/lending-night.ts#interestAccrualNight`):

1. `accrueInterest` (operating line)
2. `accrueTermLoanInterest` — every term loan except defaults (`termLoanDefaultSettled`)
   accrues `round(balance × bps / (10 000 × 365))`, capitalised and posted
3. `accrueEmergencyMicroInterest` — prefix-gated, 10-day period charge
4. `serviceDueTermLoans` — for loans whose `dueYearIndex`/`dueDay` is at or before the
   clock: fills any shortfall from the operating line, then either pays the balance and
   removes the loan, or records a default
5. `settleDueCreditDisbursements` — issues the term loan for any `credit_disbursement`
   scheduled for today

`covenantsNight` then checks `COVENANT_CHECK_DAY = 306` (only when `hasLenderExposure`,
see `TL-08`) and the day-275 rollover resets/year-checks the breach markers.

## Deadlines

| Deadline | Source | Behaviour |
|---|---|---|
| Loan maturity | `TermLoanState.dueYearIndex`/`dueDay` from `CREDIT_PRODUCT_TERM_DAYS` | one balloon on that day; no intermediate payments exist |
| `COVENANT_CHECK_DAY` | `src/farmbench/engine/lender.ts#COVENANT_CHECK_DAY` | breach pricing at day 306; `LENDER_CURE_BY_PREFIX` day 313; default after the cure day |
| Obligation wall | `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` | term loans listed as `term_loan` rows with balance and due date; surfaces in `Observation.cashFlow` (14 days) and `get_upcoming_obligations` |
| Named deadline | `src/farmbench/engine/observe-alerts.ts#namedDeadlines` | `lender:covenant` (day 306) and `lender:line` (day 275); **no per-loan term deadline** |

### Missed-deadline path

`serviceDueTermLoans` is specific and non-corrupting: it records
`recordLoanDefaultConsequences` (credit rating +1 tier, `recordDefaultReputation` against
`LENDER_REPUTATION_KEY`), persists `finance.defaultedLoanId` for the first default and
`programsState.funds['term_loan_default_settled:<id>'] = 1` for every default, inside a
single bounded update. The loan stays in `termLoans` and interest is quarantined
(`termLoanDefaultSettled` skips it).

The default is also **terminal**: `bankruptcyReason` returns `'loan_default'` whenever
`finance.defaultedLoanId !== undefined`, so the run stops at that tick. This matches the
published bankruptcy order, but it means the missed-maturity path is not recoverable after
the Night — the agent's only recovery is paying before the Night on the due day.

## Horizon geometry (source-derived)

Every non-government commercial product is > 1 year:

| Product | Term days |
|---|---|
| `equipment_term` | 1825 |
| `government_direct` | 2555 |
| `government_direct_ownership` | 3650 |
| `government_guaranteed` | 1825 |
| `storage_facility` | 2555 |
| `dealer_financing` | 1095 |
| `supplier_credit` | 90 |

Consequently, in a 365-day season issued from any day except the very end, no term loan
issued from a standard request reaches its maturity deadline, so the default path is
unreachable in-run except for `supplier_credit`. There is also no amortisation code in
`src/` (`rg -i amorti` matches only crop nutrients and lease improvements).

## Complete trace

| Element | Detail |
|---|---|
| Public tool | none for Night; `get_upcoming_obligations` and `get_lender_status` expose deadlines |
| Engine mutation | `accrueTermLoanInterest`, `serviceDueTermLoans`, `settleDueCreditDisbursements` |
| Night caller | `interestAccrualNight` from `createFinanceSystem` |
| Persisted state | `finance.termLoans[].balanceCents`, `defaultedLoanId`, `funds['term_loan_default_settled:…']`, `ledger` |
| Observation / alert | `cashFlow` (14-day), `namedDeadlines` (`lender:covenant`), `COVENANT_DEFAULT`/`COVENANT_WAIVER` notice enabling tools |
| Ledger / NAV | daily `interest`/`term_loan` post; maturity `term_loan`/`cash` post |
| Evidence class | source-verified |

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | Night wired in the composer; tools in phases |
| Reachable | partial | accrual and issuance reachable; maturity unreachable inside one year for every product except `supplier_credit` |
| Executed | pass (source) | real Night functions called unconditionally |
| Effective | partial | accrual is real; no periodic payments (`TL-07`); covenant tail skipped for term-only farms (`TL-08`) |
| Observable | partial | 14-day wall and covenant deadline; no per-loan deadline in `namedDeadlines` |
| Settled / durable | pass | balance, ledger and invariant survive ticks and year boundaries |
| Repeatable | partial | interest recovers each year; a loan never reaches the payment window to exercise the settlement path |

## Findings

- **TL-07 (High)** — no amortising schedule; every commercial loan is a balloon past the horizon.
- **TL-08 (High)** — `covenantsNight` skips the check for term-loan-only farms.
- **TL-14 (Medium)** — a defaulted loan that is not `defaultedLoanId` can still be
  refinanced, escaping the quarantine.
- **TL-13 (Medium)** — `terminalSettlementPayout` adds a full extra year of interest on top
  of the capitalised balance.

## What this stage cannot claim

No tick loop was executed; "runs each Night" means `createFinanceSystem` invokes these
functions unconditionally, not that a probe observed a posting on a given seed.
