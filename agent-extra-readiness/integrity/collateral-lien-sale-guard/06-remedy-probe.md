# Stage 6 — Remedy probe

## Question

When a covenant is breached, does `covenantRemedy` debit cash and post a balanced ledger entry, or only emit a notice?

## Intended contract (docs)

`lat.md/finance.md#Lender covenants and collateral:25-29` says `covenantRemedy` applies the remedy. `src/farmbench/engine/lender.ts:34-38` publishes `WAIVER_REQUEST_FEE_CENTS = 25_000` and `BREACH_RATE_STEP_UP_PTS = 1`; `covenantRemedy` (`:335-353`) returns `waiverFeeCents = 25_000 × breachCount` and a 1-point step-up. `lat.md/invariants.md#Invariant hub:7-11` requires ledger cash to equal `finance.cashCents`.

## What works

- **The fee is a real cash debit.** Direct harness at `clock.day = 306` with a filed package: `cashBefore 10,000,000 → cashAfter 9,975,000` (`cashDelta -25,000`), and `finance.cashCents` was re-derived from the ledger (`accountBalanceCents(ledger,'cash')`) at line 662, preserving the cash/ledger invariant.
- **It is a real balanced posting.** `probe-ledger.ts`: ledger `postings` went 1 → 2; the added `POST-000002` (memo `Covenant waiver request (0)`) debits `professional_fees 25,000` and credits `cash 25,000`; the `cash` account's `creditsCents` rose from 0 to 25,000. This routes through `src/farmbench/engine/ledger.ts#postLedgerEntry:127`, not a notice-only record.
- **Markers, notice and rate step-up are written together.** `applicationsAdded` = `covenant_waiver:0`, `lender_cure_by:0:306`, `covenant_breach_open:0:insurance_maintained`; `funds.lender_spread_step_up_pts = 1`; a `COVENANT_WAIVER` notice was appended.
- **The fee survives a real season.** 306-day A/B: cash 9,349,716c (no package) vs 9,324,716c (package) — exactly -25,000c — with the `COVENANT_WAIVER` notice dated at Night on day 306.

## What is broken or missing for an AI agent

- **The rate step-up is not a cash debit.** With a 1,000,000c operating-line balance, `interestAccrualNight` with step 0 left debt at 1,000,329c after one Night; with step 1 it left 1,000,356c (+27c). `finance.cashCents` did not change in either arm. The step-up is posted to the ledger by `src/farmbench/engine/finance.ts#accrueInterest:117-160` as `interest` debit / `accrued_interest` credit, so it changes debt and future repayment burden, not cash on the breach night. An agent expecting "covenant remedies change cash" will see cash move only for the waiver fee.
- **The waiver is once per year.** `covenant_waiver:<yearIndex>` is a single key (`lender.ts:635-638`), so a second breach later in the same year adds breach markers and keeps `standingBand: RESTRICTED` but posts no additional fee and no additional step-up, even though `covenantRemedy(breachCount)` scales the fee with breach count. Multiple simultaneous breaches do scale the first fee; sequential ones do not.
- **The cure-by date equals the check date.** `remedy.cureByDay = COVENANT_CHECK_DAY = 306` (`lender.ts:351`), so the notice says "cure by day 306" on day 306. The "uncured past deadline" default then fires as early as day 307, giving the agent effectively no cure window.

## Fix

1. Document in `get_lender_status`/observation that only the waiver fee is cash-moving and the step-up is debt-side; expose `accruedStepUpPts` and `waiverFeeCents` in the status payload.
2. Key the waiver on `(yearIndex, covenant)` (or track a paid-fee set) so a newly arising breach in the same year posts a fresh fee/step-up.
3. Set `cureByDay` to a published later date (e.g. `COVENANT_CHECK_DAY + CURE_WINDOW_DAYS`) and use that date in both `lender_cure_by:*` and the `COVENANT_DEFAULT` condition at `lender.ts:693-696`.

## Evidence citations

`src/farmbench/engine/lender.ts#covenantRemedy:335-353`, `#checkLenderCovenants:612-727` (posting 640-656, cash sync 660-663, funds 671-676, notice 678-688); `src/farmbench/engine/ledger.ts#postLedgerEntry:127`, `#LedgerState:48-51`; `src/farmbench/engine/finance.ts#accrueInterest:117-160`; `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight:52-85`; `--seed 1` probe fields `C_harness.withDocs`, `added[POST-000002]`, `interest.noStep/withStep`, `season cash delta`.
