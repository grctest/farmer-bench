# Gate 9 - Settled and durable

**Verdict: Partial (source-verified).** Every feedlot cash leg posts through the one balanced
ledger and survives replay by once-keys or mass clearing, but the graded-carcass lot is booked at a
price it will not settle at, the processor slot is booked to the wrong day, and transport mortality
is settled under the wrong provenance.

## Trace tuple

| Trace element | Evidence |
|---|---|
| Public tool/action and schema | `buy_livestock`, `manage_livestock feed/sell/auction/processor_delivery/remove_manure`, `send_to_processing`, `process_livestock`, `sell_product` |
| Registration/availability predicate | `M/A/E` |
| Handler | As gates 2 and 8 |
| Engine mutation | `ledger.ts#postLedgerEntry` (balanced, monotonic posting sequence, once-key short-circuit); `livestock-value.ts#removeHeadAndValue`, `#livestockSaleBookValueEntries`, `#livestockWriteOffEntries` |
| Scheduler/Night caller | `market-system.ts#settleDueProcessing` pays due `processing` receivables; livestock Night can reschedule/reduce them first (`processorPickupOutcome`) |
| Persisted state | Ledger postings + nextPostingSequence, herd `valueCents`/head, lot valueCents, scheduled items, receivables account balance, slot ledger |
| Observation/alert | `get_balance_sheet`, `get_nav_breakdown`, `get_herd_status` next pickup
| Recovery action | Re-book; no duplicate posting |
| Buyer/disposal outlet | As gate 8 |
| Ledger/NAV settlement | See reconciliation below |
| Source and evidence class | Symbols above; **source-verified** |

## Settlement reconciliation (feedlot)

| Event | Ledger |
|---|---|
| Buy 10 head | debit `livestock` 1,200,000 c + debit `inventory` starter feed; credit `cash` |
| Feed consumed at Night | debit `feed`; credit `inventory` (consumed reserve value) |
| Death | debit `losses`; credit `livestock` (proportional book value) |
| `send_to_processing` | debit `receivables` (net payout); credit `livestock` (removed value); margin to `livestock_sales` or shortfall to `losses` |
| `process_livestock` | debit `inventory` (lot value); credit `livestock`; gain/loss to `livestock_sales` |
| `sell_product` | debit `cash`; credit `inventory` (lot book value); margin/loss to `livestock_sales`/`losses` |
| Pickup settlement | debit `cash`; credit `receivables` |
| Pickup missed | amount reduced 10-25% and rescheduled +3 days before settlement - no second receivable |

## Invariants and gaps

- `postLedgerEntry` refuses unbalanced entries and reuses no posting id; every handler derives
  `finance.cashCents` from the posted ledger (`accountBalanceCents`), so the cash mirror cannot drift.
- Replay: once-keys guard cleanup, remediation, overtime, evasion fines and residue fines; mass
  clearing (`manureKg`, inventory lots) makes a retried action a no-op or an
  `INSUFFICIENT_INVENTORY` refusal. `withPersistedResidueResults` stores the seeded residue result
  on the lot so a retry does not re-roll.
- **FL-01**: the graded-carcass lot is booked at live weight x carcass price but settles at the
  grade-adjusted carcass basis, so NAV carries an unrealized overstatement until the sale posts the
  difference to `losses`.
- **FL-02**: the slot is booked on the booking day, so the persisted capacity does not describe the
  delivery day; two loads can be booked for one pickup day.
- **FL-10**: transport mortality head leaves as a `processing` movement, so the disposal liability
  is never posted.
- **FL-09**: a splicing sale can drop unposted disposal obligations with the herd row.
- The `PROC-N` scheduled id is `PROC-<year>-<day>-<scheduled.length+1>`; two deliveries in one call
  sequence get distinct ids because `scheduled` grows after each accepted call, and the dispatcher
  commit is sequential, so no duplicate id was found.
