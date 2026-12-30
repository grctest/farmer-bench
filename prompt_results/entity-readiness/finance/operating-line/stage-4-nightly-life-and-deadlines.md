# Stage 4 — Nightly life and deadlines

## Scope

Verify the instrument's nightly or annual lifecycle (accrual, margin, premium decay, notice
and payment days) runs in the engine/Night system, with a specific deadline and a
non-destructive missed-deadline path. Seed `1`, ruleset `realism_v1`, opening `standard`,
horizon 365 days. Evidence class: `source-verified` only.

## Nightly order for this instrument

`createFinanceSystem` (`src/farmbench/engine/finance-system.ts`) returns early outside the
`night` phase, then runs, in order, `interestAccrualNight` then `settlementSweepsNight`
then `covenantsNight` (`src/farmbench/engine/finance/lending-night.ts`). `covenantsNight`
is the last finance step and runs after auxiliary settlement so it sees the complete Night.

### `interestAccrualNight`

1. `operatingLineRateBps(state, clock)` → `accrueInterest` (one day).
2. `accrueTermLoanInterest`, `accrueEmergencyMicroInterest`, `serviceDueTermLoans`,
   `settleDueCreditDisbursements`.
3. If `cashCents < 0` and headroom > 0, draws on the line up to
   `min(-cash, availableCredit, persistedLimit + collateralHeadroom - debt)`. The draw is a
   real `borrowOperatingLine` posting; no covenant marker is written for this automatic
   coverage draw (documented in the comment).

### `covenantsNight`

1. Day 1 clears `lender_consent:new_debt` markers and resets `capex_cents`.
2. If there is lender exposure (`debtCents > 0` or a filed document), calls
   `checkLenderCovenants(checked, clock, computeNav(checked).total)`.
3. `rolloverOperatingLine(next, clock)`.
4. `applyOverdraftDistress`.
5. Increments `negativeCashDays` (cash below -200,000¢) and `insolventDays` (NAV < 0);
   promotes a `mandatoryPaymentFailure` candidate when cash < -200,000¢ and debt has
   reached the operating line.

## Deadlines and consequences

| Day / rule | Mechanics | Missing/late path |
|---|---|---|
| Review window days 1–30 (and day 275+) | `file_lender_package` records year-stamped document evidence, `lender_filed_day`, persisted `lender_line_limit:<year>:cents` and `lender_line_spread:<year>:pts` using `operatingLineLimit` (80% haircut + 1pt spread if incomplete, RESTRICTED band) | No filing → no persisted limit (tier cap still applies); at rollover an unfiled/out-of-window package is treated as incomplete |
| Day 275 (`OPERATING_LINE_DUE_DAY`) | `rolloverOperatingLine`: rolls forward if package complete **and** no open covenant breaches; otherwise freezes `operatingLineCents` at `min(line, debt)` and stores `operating_line_pre_freeze:<year>`, emits `OPERATING_LINE_FROZEN` / `OPERATING_LINE_RESTORED` notice | Non-destructive: debt remains, line frozen, notice + enabling tool `get_lender_status`; next clean rollover restores the pre-freeze line |
| Day 306 (`COVENANT_CHECK_DAY`) | `checkLenderCovenants` evaluates 7 covenants with thresholds `500,000¢` WC / `0.6` debt-to-NAV / `1.2` current ratio / `200,000¢` capex | Breaches post a 25,000¢/breach waiver fee (debit `professional_fees`, credit `cash`), add `1` spread point per night (persisted `lender_spread_step_up_pts`), set `lender_cure_by:<year>:313` and open-breach markers; on a clean night markers clear and step-up resets |
| Day 313 (306 + `CURE_WINDOW_DAYS`) | If a breach remains after this day, posts a once-per-year `covenant_default:<year>` marker, `applyCreditRatingEvent('defaulted_loan')`, and `recordDefaultReputation` | Non-destructive: no liquidation or forced sale; notice `COVENANT_DEFAULT`; the line remains (already frozen at day 275 if the breach was open then) |
| Nightly overdraft | `applyOverdraftDistress`: cash < 0 and debt ≥ line for 3 consecutive `negativeCashDays` → 10,000¢ fee, rating downgrade, once per year (`distress_fee:<year>`) | Non-destructive charge; rating floor D |
| Nightly negative cash | If debt at line and cash < -200,000¢ for 5 days → `bankruptcyReason` = `persistent_negative_cash` | Terminal state check, not a tool refusal |

Deadlines are exposed through `namedDeadlines` (`src/farmbench/engine/observe-alerts.ts`:
`lender:line` with `get_lender_status` and `lender:covenant`), `get_upcoming_obligations`
(`upcomingNamedDeadlines` → `line_due`, `covenant_check`) and `get_credit_status`
(`operatingLine.rolloverDay`).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `get_upcoming_obligations`, observation deadlines, `get_credit_status` |
| Reachable | pass | Night composer runs every night; no state gate for finance |
| Executed | pass (source) | `interestAccrualNight` → `covenantsNight` → `checkLenderCovenants` → `rolloverOperatingLine` → `applyOverdraftDistress` |
| Effective | pass | interest accrues, line rolls/freezes, covenant fees/steps/defaults are applied |
| Observable | pass | `OPERATING_LINE_FROZEN`/`RESTORED`, `COVENANT_WAIVER`, `COVENANT_DEFAULT`, `OVERDRAFT_DISTRESS` notices; deadlines |
| Settled / durable | pass | all postings balanced; markers year-scoped; debt survives year boundary |
| Repeatable | pass | clean rollover restored next year; overnight draw capped; default marker once |

## Complete trace

| Element | Detail |
|---|---|
| Public tools | `get_upcoming_obligations`, `get_credit_status`, `get_lender_status`, `file_lender_package` |
| Scheduler/Night caller | `src/farmbench/engine/finance-system.ts#createFinanceSystem` (night only) |
| Accrual | `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight` → `src/farmbench/engine/finance.ts#accrueInterest` |
| Rollover | `src/farmbench/engine/lender.ts#rolloverOperatingLine` |
| Covenant check | `src/farmbench/engine/lender.ts#checkLenderCovenants` |
| Overdraft | `src/farmbench/engine/credit.ts#applyOverdraftDistress` |
| Persisted state | `finance.*`, `programsState.applications` (`covenant_breach_open:`, `covenant_waiver:`, `covenant_default:`, `lender_cure_by:`, `lender_consent:new_debt`, `new_debt_without_consent:`), `funds` (`lender_spread_step_up_pts`, `lender_line_limit:<year>:cents`, `lender_line_spread:<year>:pts`, `lender_filed_day:<year>`, `operating_line_pre_freeze:<year>`, `capex_cents`) |
| Invariants | `assertProgramsState` (year-scoped marker shape, non-negative finite funds), `assertLedger`, `assertFinance` |
| Observation / alerts | titled notices and observation `deadlines`; `lender` block only when pledged/breach/default (`OL-16`) |
| Ledger / NAV | interest, fees, overdraw auto-draw; NAV includes debt |
| Evidence class | `source-verified` |

## Findings

- **OL-16 (Low)** — the per-state `lender` observation (due day, days remaining,
  pledge status) is gated on pledge/breach/default; the deadline list still names the
  dates and `cashFlow` carries headroom.

## What this stage cannot claim

No Night was executed end to end; the cycle is proven by source order only. The
`operatingLineRateBps` clamp (`OL-11`) means the accrual amount is constant.
