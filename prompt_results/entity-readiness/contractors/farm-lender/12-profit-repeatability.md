# Stage 12 - Profit and repeatability

**Contract:** reconcile the cost of credit (fees, spread, waiver, guarantee) against the value of working capital in a fixed-seed season, including a rollover attempt; report technical support and economic viability separately; do not infer value from a scripted reference or a single seed.

**Recorded configuration for any future probe:** seed `3` (the committed reference-artifact seed, `lat.md/scoring.md`), ruleset `realism_v1` (the sole ruleset, `lat.md/architecture.md`), opening scenario `standard` (canonical opening, `lat.md/state-model.md`), horizon 365 days / 1,460 ticks. **No run was executed in this audit** (operator constraint: no tests, no check chain, no live provider).

**Verdict:** Not verifiable for economics; Partial for technical repeatability.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Cost of credit is priced | constants below from `lender.ts`/`credit.ts`/`finance-credit.ts` | source-verified |
| Value of working capital is priced | 5,000,000-cent opening line (`scenario.ts:82-83`), 8% prime, rating spreads 2.5/4/6 pts (`credit.ts:81-85`), 60% advance on collateral (`credit.ts:958`) | source-verified |
| Rollover attempt has a path | `rolloverOperatingLine` at day 275; success is a no-op, failure freezes the line | source-verified |
| Second cycle works | a later successful rollover cannot restore a frozen line; no writer raises `operatingLineCents` | source-verified |
| Fixed-seed 365-day run performed | none | runtime: not re-probed |

## Cost of credit (published constants)

| Item | Amount | Source |
|---|---|---|
| Accountant projection consult | 20,000¢ fee, 5-day lag; artifact quality must be >= 0.5 | `consultation.ts:61-68`, `#MIN_PROJECTION_QUALITY` |
| Operating-line rate | `8% + rating spread` x standing factor | `credit.ts#DEFAULT_PRIME_PCT`, `#RATING_SPREAD_PCT` |
| Rating spread | A 2.5 pts, B 4.0, C 6.0 | `credit.ts` |
| Incomplete package | +1 pt and 80% limit | `lender.ts` |
| Covenant breach waiver | 25,000¢ per breached covenant, +1 pt step-up | `lender.ts#covenantRemedy` |
| Guarantee | 150 bps fee on the guaranteed portion; rate discount 200 bps x coverage (180 bps at 90%) | `lender.ts#guaranteePricingCents` |
| Returned payment | 3,500¢ per call | `lender.ts#RETURNED_PAYMENT_FEE_CENTS` |
| Supplier reinstatement | 3,500¢ | `lender.ts#SUPPLIER_REINSTATEMENT_FEE_CENTS` |
| Overdraft distress | 10,000¢ once per year after 3 days at the line | `credit.ts#OVERDRAFT_DISTRESS_FEE_CENTS` |
| Emergency micro | 8% per 10 days (~292%/yr), cap 500,000¢ | `credit.ts` |

Source-derived arithmetic: a fully drawn 5,000,000-cent line at the A-rate of 10.5% costs 525,000 cents of interest a year; one spread point on the same balance is 50,000 cents, which is 2.5x the accountant fee. So the rate value of a complete package can exceed its direct cost **if** the line stays drawable. On the canonical opening farm it does not: a complete filing persists a zero limit because the borrowing base is zero. A frozen line has no rate value at all because no further debt can be drawn voluntarily.

## Trace

- **Public tool/action and exact schema:** `request_credit`, `file_lender_package`, `borrow_operating_line`, `pay_off_lien`, `release_lien`.
- **Registration and availability predicate:** unconditional.
- **Handler:** `finance-credit.ts`, `finance.ts`.
- **Engine mutation:** `operatingLineLimit`, `checkLenderCovenants`, `rolloverOperatingLine`, `borrowOperatingLine`.
- **Scheduler/Night caller:** `lending-night.ts#interestAccrualNight`, `#covenantsNight`.
- **Persisted state and invariants:** terms funds, markers, frozen line.
- **Observation/alert:** deadlines and `get_lender_status`.
- **Ledger/NAV settlement:** interest and fees; debt in NAV.
- **Exact source symbol:** `src/farmbench/engine/lender.ts#operatingLineLimit`, `#rolloverOperatingLine`.
- **Evidence class:** source-verified arithmetic; economic outcome not verified.

## Assessment

Technical support for the credit *instruments* is real, but the package/rollover loop does not close: filing can only reduce the draw ceiling, the Night passes can borrow past that ceiling, and a refused rollover is permanent. Economic viability is therefore **not established**. I do not claim profitability or loss from this source-only audit; the prior report's "economic: priced through instruments, solvency value not established" conclusion is consistent and remains unproven in either direction.

## Findings

- LEND-05, LEND-06, LEND-07 (High); LEND-10, LEND-11 (Medium).
