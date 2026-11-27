# Stage 7 — Settlement

## Question

Are the waiver fee and rate step-up posted to the ledger so cash and debt change observably and settle correctly?

## Intended contract (docs)

`lat.md/finance.md#Ledger:7-11` requires every money movement to be a balanced posting and pins `postLedgerEntry`, `accountBalanceCents`, and `assertLedgerBalanced`. `lat.md/invariants.md#Invariant hub:7-11` enforces `ledger cash === finance.cashCents` on every tick. `lat.md/scoring#NAV and outcomes` makes cash a scored input.

## What works

- Fee settlement is a textbook balanced posting: `professional_fees` debit 25,000 / `cash` credit 25,000 (`POST-000002`), with `finance.cashCents` immediately recomputed from `accountBalanceCents(ledger,'cash')`. The invariant therefore holds on the next tick — the 306-day season completed to day 307 / 1224 ticks with the fee applied.
- The rate step-up reaches the priced interest path: `funds.lender_spread_step_up_pts = 1` is read by `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight:60-67` and added to `lineRateBps`. With a real 1,000,000c line, one Night accrued 329c at step 0 and 356c at step 1, and `accrueInterest` posts `interest`/`accrued_interest` balanced entries (`finance.ts:132-159`).
- The 306-day season A/B is a clean settlement proof: identical clock/ticks in both arms, only the filed-package arm carries the fee, the waiver markers, and the 25,000c lower cash. Nothing was hand-authored.

## What is broken or missing for an AI agent

- **No step-up ledger posting at remedy time.** The step-up only changes the rate used by a later `accrueInterest` call; if the farm has no debt (the `--seed 1` opening has `debtCents: 0`), the step-up has **zero** observable effect on cash, debt, or ledger for the rest of the run. In our season A/B both arms had no borrowing, so the only settlement difference was the 25,000c fee. An agent that breaches while debt-free pays the fee but gets no rate consequence at all.
- **Fee is booked to `professional_fees`, not a lender-specific account.** The chart of accounts (`ledger.ts#CHART_OF_ACCOUNTS:55+`) has no `lender_fees` account, so reports cannot attribute the waiver cost to the lender without parsing the memo string `Covenant waiver request (0)`.
- **Default settlement is partial.** At `lender.ts:697-709`, an uncured breach sets `defaultedLoanId` to `termLoans[0].id` if one exists; with no term loan the default is recorded only as an application marker + notice. No principal is accelerated and no fee is posted at default. In the `--seed 1` filed season, `defaultMarkers: 1` appeared by day 316 with no extra cash movement.

## Fix

1. Post a small explicit `lender_fee`/`accrued_interest` adjustment at the moment the step-up is recorded, or document that the step-up only bites when debt is outstanding; surface `stepUpActive` and `stepUpBaseRateBps` in `get_lender_status`.
2. Add a `lender_fees` account (or a `covenant_remedy` sub-account) to `CHART_OF_ACCOUNTS` and post the waiver there instead of the generic `professional_fees`.
3. Make default finalization post a balanced default fee and accelerate at least the named term loan, or downgrade the `COVENANT_DEFAULT` notice wording to "marked in default" so it is not read as a cash-moving settlement.

## Evidence citations

`src/farmbench/engine/lender.ts#checkLenderCovenants:640-656`, `:697-721`; `src/farmbench/engine/ledger.ts#CHART_OF_ACCOUNTS:55+`, `#postLedgerEntry:127`; `src/farmbench/engine/finance.ts#accrueInterest:117-160`; `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight:52-85`; `--seed 1` probe fields `added[POST-000002]`, `cashAccountAfter`, `interest.stepUpCashDelta: 0`, `season clock/ticks`, `probe-duplicates defaultMarkers: 1`.
