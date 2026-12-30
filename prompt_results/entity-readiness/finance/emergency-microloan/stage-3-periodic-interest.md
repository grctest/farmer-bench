# Stage 3 — Periodic interest

## Scope

Interest accrues once per 10-day period at the published flat rate, not per tick and not from a caller rate.

## End-to-end trace

| Element | Finding | Source symbol | Evidence class |
|---|---|---|---|
| Public tool | `request_emergency_micro` publishes `periodRatePct: 0.08`, `periodDays: 10`, `annualEquivalentPct: 292`, `annualEquivalentBps: 29_200` and `interestChargedPerPeriodCents` | `src/farmbench/tools/registry/finance.ts` lines 663–687 | source-verified |
| Handler | No caller rate is accepted or read; the handler passes only the requested amount to `requestEmergencyMicro` | `src/farmbench/tools/registry/finance.ts` lines 598–688 | source-verified |
| Engine mutation | `requestEmergencyMicro` sets `microInterestChargedThroughDay = clock.yearIndex * 365 + clock.day` and `annualInterestBps: 0`, then issues the loan | `src/farmbench/engine/finance.ts` lines 840–851 | source-verified |
| Rate authority | Flat rate `EMERGENCY_MICRO_PERIOD_PCT = 0.08`, period `EMERGENCY_MICRO_PERIOD_DAYS = 10`; derived `EMERGENCY_MICRO_ANNUAL_EQUIVALENT_PCT/BPS` computed from `DAYS_PER_CROP_YEAR / periodDays` | `src/farmbench/engine/credit.ts` lines 125–146 | source-verified |
| Accrual function | `accrueEmergencyMicroInterest` selects loans whose id starts with `EMERG-MICRO-`, skips ids already marked defaulted, and only charges when `absoluteDay >= chargedThrough + 10`; it charges `emergencyMicroLoanInterestCents(loan.balanceCents, 1)`, adds it to `balanceCents`, and sets `microInterestChargedThroughDay = absoluteDay` | `src/farmbench/engine/finance.ts#accrueEmergencyMicroInterest` line 619 | source-verified |
| Night caller | `createFinanceSystem` runs only at `phase === 'night'`; `interestAccrualNight` calls `accrueEmergencyMicroInterest` before `serviceDueTermLoans` | `src/farmbench/engine/finance-system.ts` lines 133–136, 180; `src/farmbench/engine/finance/lending-night.ts` lines 108–112 | source-verified |
| Observation | `emergencyMicroCreditObservation` publishes `periodRatePct`, `periodDays`, `annualEquivalentPct`, `annualEquivalentBps`, and per-loan `nextChargeYearIndex`/`nextChargeDay`/`nextChargeCents`/`accruedChargeCents` | `src/farmbench/engine/credit.ts` lines 218–260 | source-verified |
| Ledger effect | The period charge posts one balanced entry: `interest` debit / `term_loan` credit. It is idempotent within a period because it is gated by `microInterestChargedThroughDay` | `src/farmbench/engine/finance.ts` lines 654–675 | source-verified |
| NAV effect | The capitalized charge raises `termLoans[].balanceCents`, which raises `termLoanDebt` and therefore `navLiabilityTotalCents` by the same amount | `src/farmbench/engine/scoring.ts` lines 934–939, 1522–1524 | source-verified |

### Arithmetic check

For a 100,000c draw on day 1 of year 0:

- `microInterestChargedThroughDay = 1` (absolute day).
- Night ticks on days 1..10: `absoluteDay < 11`, so no charge.
- Night of day 11: `absoluteDay = 11 >= 11`, so one charge posts: `round(100_000 * 0.08 * 1) = 8_000c`; balance becomes `108_000c`.
- Due day is `clock.day + 10 = 11`. `serviceDueTermLoans` runs after the accrual in the same Night, so a farm that does not repay manually pays `108_000c` or defaults.
- A debt-free farm on day 1 cannot accrue a per-tick charge: the Night pass is the only caller, and the `microInterestChargedThroughDay` gate blocks within-period recharges.

### Source-verified defects discovered

- **EM-05 (High):** `refinance_loan` accepts an `EMERG-MICRO-...` id. The replacement retains the prefix but drops `microInterestChargedThroughDay` and `principalCents`, and is due a year later. The fallback `chargedThrough` in `accrueEmergencyMicroInterest` then computes `due - 10`, so the 8%-per-10-day schedule does not run across the year. The refinanced balance is carried at a 1% annual rate plus the 2 x 8% boundary charges. See [findings-and-fixes.md](findings-and-fixes.md#em-05).
- **EM-06 (Medium):** Because accrual is gated on `absoluteDay >= chargedThrough + 10` and the loan is due on that same boundary, a borrower who repays inside the first ten days (including on the due day before the Night) pays zero charge. The published 8% period charge is only collected from a borrower who waits through the due-day Night. See [findings-and-fixes.md](findings-and-fixes.md#em-06).
- **EM-07 (Medium):** The loan row records `annualInterestBps: 0`. The accrual is intentionally separated from `accrueTermLoanInterest` to avoid double charging, but the row and `accruedLiabilitiesCents` then publish zero annual interest despite the 29,200 bps annual equivalent. See [findings-and-fixes.md](findings-and-fixes.md#em-07).
- **EM-08 (Medium):** `creditRatePct('emergency_micro', ...)` returns `0.08 * 36.5 = 2.92` (2.92 percent) instead of 292 percent, so `creditRateBps` returns 292 rather than 29,200. This is reachable through `get_credit_status`/`get_lender_status` what-if reads. See [findings-and-fixes.md](findings-and-fixes.md#em-08).
- **EM-12 (Low):** The draw response computes `interestChargedPerPeriodCents` as `Math.round(drawn.drawnCents * EMERGENCY_MICRO_PERIOD_PCT)` instead of calling `emergencyMicroLoanInterestCents`, duplicating the rounding authority. See [findings-and-fixes.md](findings-and-fixes.md#em-12).

### Caller-rate check

The handler reads `amountCents` and `amount` only. There is no rate, period, or due-day argument in the draw path. `accrueEmergencyMicroInterest` receives a `SimClock`, not a rate.

### Night ordering nuance

`statusNoticesNight` runs before `interestAccrualNight` in the Night chain (`src/farmbench/engine/finance-system.ts` lines 173–181). Therefore the "due today" notice is emitted before the same night's accrual and servicing; the notice is accurate for the current day, and the loan is serviced later in the same Night.

## Gate assessment

| Gate | Verdict | Note |
|---|---|---|
| Exposed | Pass (source-verified) | Accrual is internal to the Night pass; no second public tool |
| Reachable | Pass (source-verified) | Any open `EMERG-MICRO-` loan reaches accrual through `interestAccrualNight` |
| Executed | Pass (source-verified) | Accrual commits one balanced ledger entry when due |
| Effective | **Partial** | 10-day rate is flat and once-per-period in the direct path; EM-05 and EM-06 break the economic effect |
| Observable / recoverable | Pass (source-verified) | Next charge day/amount published per open loan |
| Settled / durable | Pass (source-verified) | `microInterestChargedThroughDay` persists; ledger `term_loan` ties to loan balances |
| Repeatable / economical | **Partial** | No per-tick/ caller-rate charge; EM-05 creates an underpriced year-long path, EM-06 an interest-free window |

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Flat rate is 8% and period is 10 days | source-verified | `src/farmbench/engine/credit.ts:125-146` |
| Accrual runs once per period, keyed by `microInterestChargedThroughDay` | source-verified | `src/farmbench/engine/finance.ts:619-675` |
| Night pass calls accrual then servicing | source-verified | `src/farmbench/engine/finance/lending-night.ts:108-112` |
| Finance Night only runs at night | source-verified | `src/farmbench/engine/finance-system.ts:133-136,180` |
| No caller rate parameter exists on the draw or accrual | source-verified | `src/farmbench/tools/registry/finance.ts:598-688`; `src/farmbench/engine/finance.ts:619-622` |
| Refinance replacement can carry an `EMERG-MICRO-` id | source-verified | `src/farmbench/tools/registry/finance.ts:798-873` |
| Unit test asserts the derived annual equivalent (292%) | committed-artifact | `tests/unit/engine/emergency-micro-loan.test.ts` |

## Stage verdict

**Partially functional.** The direct draw → Night accrual path is implemented, single-sourced and once per 10-day period. Source-verified defects (EM-05, EM-06, EM-07, EM-08; EM-12 low) mean the effective economics and published disclosures do not fully match the stated instrument. Runtime not re-probed.

