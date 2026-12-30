# Stage 1 — Identity and terms

## Scope

`term loan` (Term loan, a longer-dated amortising loan). Verify that its terms are
state-derived (`issueTermLoan` terms, `refinance_loan`, collateral requirements) and
exposed by `get_credit_status`/`get_lender_status` with state-derived values; a
caller-supplied rate, price, premium or deadline is a finding.

Parameters: seed `1`, ruleset `realism_v1`, opening `standard`, horizon 365 days.
Evidence class: `source-verified` only (no dispatcher probe).

## Identity in the product surface

There is no tool named `term_loan`. The entity is a financial record
(`TermLoanState`, `src/farmbench/engine/state/finance-state.ts`) written by three
authorities and read by two status tools:

| Role | Tool / symbol |
|---|---|
| Open | `request_credit` (`product` ∈ `REQUESTABLE_CREDIT_PRODUCTS`) — `src/farmbench/tools/registry/finance-credit.ts#financeCreditToolEntries` |
| Close voluntarily | `repay_term_loan` — `src/farmbench/tools/registry/finance.ts#financeToolEntries` |
| Roll maturity | `refinance_loan` — `src/farmbench/tools/registry/finance.ts#financeToolEntries` |
| Issue (Night) | `settleDueCreditDisbursements` → `issueTermLoan` — `src/farmbench/engine/finance.ts` |
| Read terms | `get_credit_status`, `get_lender_status`, `get_finance`, `get_upcoming_obligations` |

Published terms are code constants, not a mutable catalog row:

- `CREDIT_PRODUCTS` / `REQUESTABLE_CREDIT_PRODUCTS` (`src/farmbench/engine/credit.ts`,
  `src/farmbench/tools/registry/finance-credit.ts`)
- `CREDIT_PRODUCT_TERM_DAYS`: `equipment_term 1825`, `government_direct 2555`,
  `government_direct_ownership 3650`, `government_guaranteed 1825`,
  `storage_facility 2555`, `dealer_financing 1095`, `supplier_credit 90`
- `BASE_LAG_DAYS`: 7/45/75/21/30/2/1 days (government direct rating-scaled 30/45/60)
- `CREDIT_PRODUCT_CAPS_CENTS`: FSA calibrated caps for the three government products,
  `COMMERCIAL_CREDIT_MAX_CENTS = 100_000_000` for the commercial products
- `DEFAULT_PRIME_PCT = 8.0`, `RATING_SPREAD_PCT` (`A 2.5`, `B 4.0`, `C 6.0`)
- `CALIBRATED_LENDERS` (`equipmentTerm.downPaymentPct 20`, `storage_facility` 15,
  `fsaGuaranteed.federalGuaranteePct 90`) — `src/farmbench/engine/calibrated-finance.ts`
- `REFINANCE_FEE_PCT = 0.01`, `REFINANCE_RATE_STEP_UP_BPS = 100`
- `GUARANTEE_FEE_BPS = 150`, `GUARANTEE_RATE_DISCOUNT_BPS = 200`
- `COVENANT_CHECK_DAY = 306`, `CURE_WINDOW_DAYS = 7`, `COVENANT_THRESHOLDS`,
  `LENDER_COVENANTS` — `src/farmbench/engine/lender.ts`

### State-derived exposure

`get_credit_status` (`src/farmbench/tools/registry/finance.ts#financeToolEntries`,
phase `*`) publishes `termLoans` (`id`, `balanceCents`, `annualInterestBps`,
`dueYearIndex`, `dueDay`), `defaultedLoanId`, `lenderStandingScore`,
`lenderStandingFactor`, `primePct`, `rateBps`, `authoritativeProduct`,
`availabilityReason`, `nextDue` (30-day obligation wall). Caller `rating`/`product`/
`amountCents`/rate keys are honoured only under `whatIf: true`, otherwise echoed in
`ignoredArgs` (`CREDIT_RATE_TENOR_ARG_KEYS`). `get_lender_status` publishes the same
`termLoans` list plus `covenants`/`covenantInputs`/`pledgedCollateral`. `get_finance`
returns the raw `finance` record (including `termLoans`) in phase `*`.

### Gaps recorded here

- **TL-07 (High)** — no `amortisation` exists anywhere in `src/`; the loan is a single
  maturity, interest capitalised into `balanceCents` nightly. Every commercial term is
  1,095–3,650 days, so the entity has no payment term inside the 365-day horizon.
- **TL-11 (Medium)** — `get_credit_status.rateBps` is
  `creditRateBps(authoritativeProduct, authoritativeRating, DEFAULT_PRIME_PCT)` and does
  not include the persisted `lenderStandingTermFactor` nor the guarantee discount that
  `issueTermLoan`/`settleDueCreditDisbursements` actually charge.
- **TL-18 (Low, recorded in stage 7)** — `authoritativeProduct` is hard-coded to
  `equipment_term` (or `government_direct` after a denial), so the `availability`,
  `decision` and `rateBps` readouts describe that product, not the caller's requested
  product, outside `whatIf`.

## Complete trace

| Element | Detail |
|---|---|
| Public tools | `request_credit`, `repay_term_loan`, `refinance_loan`, `get_credit_status`, `get_lender_status`, `get_finance`, `get_upcoming_obligations` |
| Registration | one entry per name in `financeCreditToolEntries` / `financeToolEntries`; no duplicate, no placeholder; phases `M/A/E` for writes, `*` for reads |
| Availability | no `available` predicate; all reachable from the standard opening; `availableToolsForState` admits them in the declared phases |
| Engine reads | `creditRatingFromApplications`, `creditProductAvailable`, `creditDecision`, `creditRateBps`, `lenderStandingTermFactor`, `creditProductCapCents`, `borrowingBaseFromState`, `computeNav` |
| Night | `interestAccrualNight` calls `accrueTermLoanInterest` and `serviceDueTermLoans`; `covenantsNight` (only when `hasLenderExposure`) |
| Persisted state | `finance.termLoans[]`, `finance.defaultedLoanId`, `programsState.applications`, `programsState.funds` (`credit_<id>_rateBps`, `credit_request_seq`, `refinance_seq`, `term_loan_default_settled:<id>`) |
| Observation | `Observation.finance` (cash/debt/line only), `Observation.lender` (conditional), 14-day `cashFlow` wall, `lender:covenant` named deadline |
| Ledger / NAV | `term_loan` liability ledger account; `computeNav` counts `termLoans` as debt; `assertStateInvariants` pins ledger `term_loan` to the sum of loan balances |
| Evidence class | source-verified |

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | exactly one registry entry per tool; no placeholder or shadow registration; schema admits every handler argument aliases (see verification) |
| Reachable | pass | `availableToolsForState(standardOpening, 'morning')` admits all tools from declared phases |
| Executed | pass (source) | handlers call real engine functions; no caller-forged rate/deadline outside `whatIf` |
| Effective | partial | terms are state-derived, but the displayed rate is not the charged rate (`TL-11`) and no amortising schedule exists (`TL-07`) |
| Observable | partial | terms exposed by status tools, `get_finance`, obligation wall; observation does not carry them (`TL-12`) |
| Settled / durable | pass | persistent state + balanced ledger; invariant pins ledger to loan sum |
| Repeatable | partial | new one request per product per year, but the position cannot reach a payment term inside one year (`TL-07`) |

## Findings

- **TL-07 (High)** — instrument is an interest-capitalising bullet loan, not an amortising loan.
- **TL-11 (Medium)** — quoted rate differs from charged rate.
- **TL-18 (Low)** — `get_credit_status` results describe `equipment_term`/`government_direct` rather than the requested product.

## What this stage cannot claim

No dispatcher probe was run; `get_credit_status` output is read from source, not observed
at runtime, and no fixed-seed 365-day run was executed.
