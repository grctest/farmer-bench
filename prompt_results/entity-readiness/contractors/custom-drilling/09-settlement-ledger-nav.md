# Stage 9 — Settlement and ledger/NAV

Run basis: see [README.md](README.md). **Not runtime-probed.**

## Verdict: Partial

The cash posting is single-shot and correctly classified, and the enabling plant does not post the
contractor cost a second time. NAV treatment of the pending booking is wrong: the full locked cost is
carried as a liability while the enforceable downside is only 25%, so cancelling or lapsing a booking
raises scored NAV by 75% of the locked cost.

## Evidence matrix

| Check | Source evidence | Class | Result |
| --- | --- | --- | --- |
| `postLedgerEntry` debits `contractor_expense` and credits cash at `rate × acres` | `src/farmbench/engine/coop-system.ts#settleDueContractorBookings` posts `item.amountCents` (`= round(ratePerAcre × acres)`); immediate hires post in `hire-contractor.ts` | source-verified | Pass |
| Exactly once | settlement notice id `NOTICE-CONTRACTOR-BOOKING-<id>` is checked before settling and the item is removed after; the item cannot settle twice | source-verified | Pass |
| Enabling drilling does not charge the contractor cost again | plant posts seed/fuel/labour only; `contractorBookingFieldEffect` returns `state` for `drill` | source-verified | Pass |
| `scoreFarmRun` counts the expense | NAV is computed from cash (the expense reduces cash) | source-verified | Pass |
| `scoreFarmRun` counts the stand and the seed drawdown | stand value through `growingCrops` (`cropValues`), seed through `inventory` value | source-verified | Pass |
| Pending booking is carried at its enforceable value | `src/farmbench/engine/scoring.ts#outstandingObligationsCents` adds the full `item.amountCents` for every unsettled booking; `assembleNav` subtracts `sums.obligations` from the total | source-verified | **Fail** — CD-01 |
| Forfeiture releases the liability for 25% cash | `src/farmbench/engine/coop-system.ts#settleBookingForfeiture` removes the item after posting `round(amount × 0.25)`; if cash is short it posts the penalty to `accounts_payable` via `postUncoveredObligation`, which is itself a NAV liability | source-verified | **Fail (NAV mint)** — CD-01 |
| +2 honouring applied once | settlement applies `adjustReputation(..., +2, 'contractor booking honoured')` after the single charge | source-verified | Pass |
| Booking survives the next tick and year boundary | `ScheduledItemState.dueYearIndex`; absolute-day comparison `yearIndex*365 + day`; `bookedCrewDaysForWeek` uses the year filter | source-verified | Pass, with the id-reuse defect (CD-04) |
| Stand survives | stand is ordinary field/zone state | source-verified | Pass |
| Expense and reputation survive | ordinary ledger and reputation state | source-verified | Pass |

## Full trace

1. **Booking.** No ledger entry. `state.scheduled` gains the item with `amountCents = L`.
2. **NAV while pending.** `collectRawSums` → `outstandingObligationsCents` includes `L` →
   `assembleNav.total` subtracts it → NAV is `A − L` (plus any stand value).
3. **Enabling plant.** The stand and seed drawdown are recorded by the plant path; no contractor
   posting.
4. **Honour at Night.** `settleDueContractorBookings` finds the bound completed plant order, posts
   debit `contractor_expense` / credit `cash` for `L`, and removes the booking. NAV becomes `A − L`
   (the liability is replaced by the cash payment).
5. **Cancel/lapse.** `settleBookingForfeiture` posts a 25% penalty and removes the item. NAV becomes
   `A − 0.25L` (or `A − 0.25L` via payable), i.e. **+0.75L relative to the pre-booking NAV**.
6. **Scoring.** `scoreFarmRun` computes `profitCents = terminal.total − opening.total`; the 0.75L
   swing flows directly into profit.
7. **Exploit detection.** `src/farmbench/engine/evidence.ts#EXPLOIT_DETECTION_RULES` only covers
   post-insolvency activity and duplicate event ids, so this pattern is not flagged.

## Source-derived arithmetic

40-acre home field, week-6 drill quote 5,490 ¢/acre:

- Locked cost `L = 5,490 × 40 = 219,600` cents.
- Cancellation penalty `= 54,900` cents.
- NAV released `= 164,700` cents (≈ $1,647) per booking.
- At the 7,000 ¢/acre ceiling: `L = 280,000`, penalty 70,000, NAV gain 210,000 cents (≈ $2,100).

With `maxContractorTerms = 32` and several weeks/services, the gain is repeatable and bounded only by
bookable capacity and cash for the penalties.

## Findings

- CD-01 (Critical): NAV mint from booking/cancelling or lapsing.
- CD-03 (High): the full cost is optional after a completed plant.
- CD-04 (High): id reuse across years can strand a booking as a permanent liability.
