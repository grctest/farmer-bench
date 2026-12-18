# Stage 9 — Settlement, ledger and NAV

**Question:** does settlement debit the contractor expense and credit cash exactly once at `ratePerAcre × acres`, avoid a second charge at work-order completion, and count the expense and durable field-value change in NAV?

**Verdict: Partial. Cash/ledger are single-shot and balanced; the successful tiling outlay is capitalized to the ledger `structures` account, which the NAV `structures` bucket does not read, so the durable tile asset is never scored (TDI-M4).**

## Evidence matrix

| Claim | Authority (exact symbol) | Evidence class | Result |
|---|---|---|---|
| One balanced posting per hire | `hire-contractor.ts` lines 1211–1223; `coop-system.ts` lines 1414–1426; `src/farmbench/engine/ledger.ts#postLedgerEntry` + `#assertLedgerBalanced` | source-verified | Pass |
| Debits `contractor_expense` on success | **no**: `accountId: tileInstalled ? 'structures' : 'contractor_expense'` (both call sites) | source-verified | **Fail vs the stated intent (TDI-M4)** |
| Debits `contractor_expense` on cancellation | `settleBookingForfeiture` posts `contractor_expense` for the 25 % penalty | source-verified | Pass |
| Charge is `ratePerAcre × acres` | immediate `costCents = round(ratePerAcre × acres)`; booked `amountCents = round(ratePerAcre × acres)` at booking (locked) | source-verified | Pass |
| Charged once | immediate path adds no scheduled item; booked path removes the item in the same state; no retry adds a second posting | source-verified | Pass |
| Work-order completion does not charge a second time | immediate path appends an already-complete order that the scheduler never re-progresses; booked path appends no order | source-verified | Pass |
| `+2` honouring applied once | `adjustReputation` in each successful path; booked replay removes the item | source-verified | Pass (but also applied when no tile was installed, TDI-H1) |
| Locked booking is on the balance sheet | `scoring.ts#outstandingObligationsCents` adds unsettled `contractor_booking` amounts | source-verified | Pass |
| Expense is counted in NAV | cash is a NAV bucket (`collectRawSums.cash`), so the cash credit reduces NAV | source-verified | Pass (indirectly) |
| Durable field-value change is counted in NAV | `collectRawSums.structures` reads `state.structures`, registered infrastructure and manure facilities; the tile lives in `field.drainage` and the ledger `structures` account is never valued | source-verified | **Fail — TDI-M4** |
| Booking/drainage/expense/reputation survive the next tick and the year boundary | all are persisted state arrays/records; no year-boundary clear of `scheduled`, `fields`, `ledger` or `reputation` was found | source-verified | Pass |
| Invariants accept the post-settlement state | `src/farmbench/engine/state/invariants-extra.ts#assertFieldDrainage` (tile design bounds), `#assertScheduledItems` (booking fields) | source-verified | Pass |

## Full trace

1. **Immediate hire.** Effect first (`installTile`), then `postLedgerEntry(next.ledger, clock, "Contractor tiling <field>", [structures debit, cash credit])`, then `finance.cashCents = accountBalanceCents(ledger,'cash')`, then reputation. The tile's own catalog `costCents` from `contractorTileInstallEffect` is discarded.
2. **Booked hire.** At booking: `amountCents` locked, no cash move, obligation counted in NAV. At settlement Night: effect attempted, then one posting (`structures` if the field ends up tiled, else `contractor_expense`), cash updated, item removed, +2. If the effect failed (frozen/already tiled), the full cost is still posted (TDI-H1).
3. **Cancellation/lapse.** Penalty = 25 % of `amountCents`, posted to `contractor_expense` or an uncovered obligation, item removed, −3.
4. **NAV.** Holding NAV = cash + inventory + machinery resale + physical structures + livestock + crops + land + receivables + prepaid + co-op equity + automation + sensors + water rights + margin + ecosystem credits + environmental quality + land enterprise − obligations − debt. The ledger `structures` account is not among the asset buckets; the physical `state.structures` array is. A tile system installed in `field.drainage` therefore adds zero NAV while its cost removes cash (and, before settlement, appears as an obligation).
5. **Persistence.** `advanceDrainageNight` decays condition on day 1 and charges maintenance; blowouts can degrade the system; none of these remove the field record. Reputation is a persisted counterparty record and survives the year.

## Stage findings

- **TDI-M4 (Medium):** durable tile capital is not scored; the `structures` ledger debit is a dead-end asset account for NAV purposes.
- **TDI-H1 (High):** the no-effect settlement is charged.
