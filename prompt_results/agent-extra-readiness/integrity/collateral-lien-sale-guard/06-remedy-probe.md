# 06 — Remedy probe

## What the docs promise

`lat.md/finance.md#Lender covenants and collateral`: a breach is "remedied through a named path rather than an opaque failure", with a waiver fee (`WAIVER_REQUEST_FEE_CENTS` = 25,000 c) and a rate step-up (`BREACH_RATE_STEP_UP_PTS` = 1), and a cure window.

## Live implementation

- `covenantRemedy(breachCount)` (`src/farmbench/engine/lender.ts:580`) returns `waiverFeeCents = 25000 × breachCount`, `rateStepUpPts = 1`, `cureByDay = 313`.
- `checkLenderCovenants` (`lender.ts:1261-1315`) on new breaches:
  - calls `postLedgerEntry(next.ledger, clock, 'Covenant waiver request (<year>)', [debit professional_fees, credit cash])`;
  - sets `finance.cashCents = accountBalanceCents(ledger, 'cash')`;
  - increments `programsState.funds.lender_spread_step_up_pts`;
  - writes `covenant_waiver:<year>`, `lender_cure_by:<year>:313`, and open breach markers;
  - pushes a `COVENANT_WAIVER` notice.

## What the probe observed (fixed seed 1, day 306)

| Field | Before | After |
|---|---|---|
| `finance.cashCents` | 10000000 | 9975000 (−25000) |
| ledger `cash` | 10000000 | 9975000 |
| ledger `professional_fees` | 0 | 25000 |
| posting | — | `POST-000002` `Covenant waiver request (0)`: debit `professional_fees` 25000 / credit `cash` 25000 |
| `lender_spread_step_up_pts` | — | 1 |
| cure marker | — | `lender_cure_by:0:313` |
| notice | — | `COVENANT_WAIVER` "Covenant breach waived for a 25000c fee; cure by day 313" |

Day 307 re-check: cash delta 0, postings delta 0 (no double charge in the cure window).
Day 314: `COVENANT_DEFAULT` notice + `covenant_default:0` marker, cash delta 0, ledger balanced.

## Assessment

- The remedy is **not** notice-only: it debits cash through a balanced `postLedgerEntry` and moves cash and the ledger in lockstep: **works**.
- Not observed: the rate step-up's effect on the operating-line rate is persisted in `lender_spread_step_up_pts` and read by `operatingLineRateBps`; there is no separate runtime probe of the resulting interest charge.

## Rate step-up observation

- `covenantRemedy` returns `rateStepUpPts: 1`; `checkLenderCovenants` adds it to `programsState.funds.lender_spread_step_up_pts`.
- That fund is read by `operatingLineRateBps` (`src/farmbench/engine/finance/lending-night.ts:75-97`), which feeds `interestAccrualNight` (`lending-night.ts:100`), so the step-up is wired into the interest path.
- On the seed-1 baseline, however, `operatingLineRateBps` is **875 bps before and after** the day-306 breach: `DEFAULT_PRIME_PCT` (8.0%) plus the rating/package spread already clamps to the calibrated commercial band ceiling (`maxRatePct: 8.75`, `src/farmbench/engine/calibrated-finance.ts:523-529`). The rate step-up is therefore persisted and read but has no cash effect on this baseline; it only matters once the farm's rating/package spread is low enough for headroom under the band.
