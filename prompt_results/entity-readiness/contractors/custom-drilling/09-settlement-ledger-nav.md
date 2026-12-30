# Stage 9 — Settlement and ledger/NAV

## Verdict

**Fully functional** (source-verified) for the intended settlement path, with
one cross-stage gap: F-02 lets a fulfilled booking be settled at 25% via
cancellation.

## Scope

Verify the one-time debit to `contractor_expense` and credit to cash at
`ratePerAcre × acres`, no second charge in `plant_field`, NAV treatment of the
expense and the stand/seed drawdown, +2 once, and durability across tick and
year boundaries.

## End-to-end trace

| Layer | Source | Detail | Evidence |
|---|---|---|---|
| Locked cost | `hire-contractor.ts` line 699 | `lockedCostCents = Math.round(ratePerAcre * acres)`; persisted as `amountCents` | source-verified |
| Obligation visibility before settlement | `scoring.ts#outstandingObligationsCents` (line ~1683) | Live `contractor_booking` amounts are included as payables so NAV is not overstated while the booking is open | source-verified |
| Night settlement | `labor-system.ts#runNightDomainPasses` (line 582) → `coop-system.ts#settleDueContractorBookings` (line 1208) | Only after `boundPlantApplication` finds the complete `plant_crop` order with the booking id; posts once | source-verified |
| Ledger entry | `ledger.ts#postLedgerEntry` called in `settleDueContractorBookings` (~line 1550) | debit `contractor_expense` (tiling uses `structures`), credit `cash`, amount = locked cost | source-verified |
| Cash book | `accountBalanceCents(ledger,'cash')` written back to `finance.cashCents` | Single write, same ledger | source-verified |
| No double charge | `plant_field` does not post the contractor cost; only seed purchase/consumption (`input-market.ts`) and its own seed expense | Verified no `contractor_expense` write in planting | source-verified |
| +2 standing once | `adjustReputation(..., CONTRACTOR_BOOKING_SETTLE_STANDING, ...)` after the ledger; booking removed from `scheduled`, dedupe notice id `NOTICE-CONTRACTOR-BOOKING-${id}` | Single | source-verified |
| NAV | `scoring.ts#scoreFarmRun` → `computeNav` uses cash (reduced by the expense) and inventory (seed drawn down), and the crop stand value from the pricer | Expense and stand/seed drawdown appear in NAV | source-verified |
| Invariants | `state/invariants-extra.ts#assertScheduledItems` (line 807) via `invariants.ts#assertStateInvariants` | Validates booking amount, quantity, service id and field reference | source-verified |
| Durability | All state is persisted in `state` (scheduled/ledger/finance/reputation/fields); `runTick` re-validates | Survives tick and year boundary | source-verified |

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Debit `contractor_expense` / credit cash once | source-verified | `settleDueContractorBookings` |
| Amount equals `round(ratePerAcre * acres)` | source-verified | handler + settlement |
| `plant_field` does not charge the contractor twice | source-verified | planting path |
| NAV includes expense, stand and seed drawdown | source-verified | `computeNav`/`collectRawSums` |
| +2 applied exactly once | source-verified | `adjustReputation` in settlement |
| Booking/stand/expense/reputation survive next tick and year | source-verified | persisted state + invariants |
| Settlement cannot be short-circuited by cancel | **no** — F-02 | `cancel_contractor_booking` |

## Findings

- **F-02 (High)** crosses into this stage: cancelling a fulfilled booking posts
  only 25% instead of the full locked cost.

## Notes

- On a booked (non-immediate) hire there is no payment at booking; the
  obligation is visible to NAV through the scheduled item until Night resolves
  it, then becomes a cash debit.

