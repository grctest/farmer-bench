# Findings and fixes - operating line of credit

Fresh source audit. Ids are this run's. Severity per the prompt rubric.

## OL-1 - Medium - `get_credit_status` does not publish the operating line's live rate

- Evidence: `src/farmbench/tools/registry/finance.ts#get_credit_status` returns
  `rateBps: creditRateBps(authoritativeProduct, authoritativeRating, DEFAULT_PRIME_PCT)`
  where `authoritativeProduct` is `equipment_term` unless a commercial denial is
  on record. The operating-line rate is only assembled in
  `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight` from
  prime + (spread + step-up + package spread) x `lenderStandingTermFactor`.
- Impact: the agent cannot see what its line actually costs; a covenant
  step-up or package spread is invisible until interest appears in the ledger.
- Fix: add `operatingLineRateBps` (and its components) to the status payload in
  `finance.ts`, computed by one shared helper used by `interestAccrualNight`.
- Regression (positive): after a covenant step-up the status rate equals the
  Night accrual rate.
- Regression (negative): a caller-supplied `rateBps` never changes either.

## OL-2 - Medium - Night cash-cover draw ignores the persisted lender package ceiling

- Evidence: `src/farmbench/tools/registry/finance.ts#borrow_operating_line`
  enforces `lenderLineLimitCents(funds, yearIndex) + collateral headroom`,
  while `interestAccrualNight` sizes its automatic draw from
  `operatingLineCents - debtCents` and calls
  `src/farmbench/engine/finance.ts#borrowOperatingLine`, which checks only the
  tier cap plus headroom.
- Impact: the same instrument has two ceilings; a filed package limit can be
  exceeded by the Night pass, which the manual tool would refuse.
- Fix: resolve the persisted line limit once and pass it to the Night cover
  draw (or have `borrowOperatingLine` accept the limit as an argument).
- Regression (positive): with a package limit below the tier cap, Night draws
  only to the package limit.
- Regression (negative): no draw occurs when headroom is zero.

## OL-3 - Low - No rollover deadline alert before day 275

- Evidence: `src/farmbench/engine/lender.ts#OPERATING_LINE_DUE_DAY = 275`
  is published only as `operatingLine.rolloverDay` by `get_credit_status`;
  `rolloverOperatingLine` notices only after the decision.
- Fix: emit a deadline/alert item through the observation deadline list in the
  days before 275.
- Regression (positive): a day-270 observation lists the rollover deadline with
  `file_lender_package` as the enabling tool.
- Regression (negative): after a successful rollover the deadline clears.

## OL-4 - Low - A repayment that pays nothing reports OK

- Evidence: `src/farmbench/engine/finance.ts#repayOperatingLine` returns the
  state unchanged when `payment <= 0`, and
  `src/farmbench/tools/registry/finance.ts#repay_operating_line` returns
  `code: 'OK'` with `paidCents: 0`.
- Impact: an agent may believe a payment settled when no cash moved.
- Fix: return a specific `NO_PAYMENT_APPLIED` code with the outstanding debt and
  cash.
- Regression (positive): repaying with debt and cash pays and reports
  `paidCents > 0`.
- Regression (negative): repaying with zero debt reports the specific code and
  moves no cash.
