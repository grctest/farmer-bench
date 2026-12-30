# Stage 09 — Settlement and ledger/NAV

**Stage verdict:** Functional (source-verified) for baling settlement; one
capacity-accounting side effect is reported under Stage 04 (CB-AUD-04).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `hire_contractor`, `cancel_contractor_booking`, `get_machinery_status`, `get_contractor_market`; expense account `contractor_expense` defined in `src/farmbench/engine/ledger.ts` (expense type). | source-verified |
| Reachable | Immediate hire requires sufficient cash or returns `INSUFFICIENT_FUNDS` with `borrow_operating_line`; booked hire requires no upfront cash and can defer/forfeit at Night. | source-verified |
| Executed | Immediate: `postLedgerEntry(next.ledger, clock, 'Contractor baling <field>', [contractor_expense debit costCents, cash credit costCents])`. Booked: `settleDueContractorBookings` posts `item.amountCents` once to the same accounts. | source-verified |
| Effective | `costCents = Math.round(ratePerAcre × acres)`; booked `amountCents = lockedCostCents` from `ratePerAcre × acres`; booked cost does not change at settlement. | source-verified |
| Observable | `hire_contractor` returns cost/rate; `get_finance`/ledger show the posting; `CONTRACTOR_BOOKING_SETTLED` notice names the settled cost and recorded-only next step. | source-verified |
| Settled | `postLedgerEntry` and `finance.cashCents` are updated in the same state transition; a second call cannot re-settle because the scheduled item is removed and the notice id guards the loop. | source-verified |
| Durable | Scheduled item, ledger, reputation and `programsState.funds` marker are persisted state; `runTick` does not add a second contractor settlement (the only Night caller is `labor-system.ts#runNightDomainPasses`). | source-verified |
| NAV | `src/farmbench/engine/scoring.ts#scoreFarmRun` → `computeNav` counts cash (reduced by the hire) and inventory (only a real hay lot would count); `outstandingObligationsCents` adds live `contractor_booking.amountCents` as a liability. | source-verified |

## Charge-once proof

1. **Immediate baling** (single handler invocation):
   - one `postLedgerEntry` (contractor_expense debit, cash credit),
   - one `workOrders` append with `status:'complete'` (no further settlement
     path),
   - one `hire_contractor_crew` marker,
   - one `adjustReputation(+2)` (via `adjustReputation`,
     `COUNTERPARTY.contractor`).
2. **Booked baling:**
   - at hire time: no ledger entry (`scheduled` item only; `effectKind:
     'recorded_only'`, `amountCents` locked);
   - at Night due: `settleDueContractorBookings` checks the notice id
     (`NOTICE-CONTRACTOR-BOOKING-<id>`), posts the single ledger entry, applies
     +2 standing, and removes the scheduled item;
   - subsequent Night ticks cannot re-find the item.
3. **Cancellation/expiry:**
   - `settleBookingForfeiture` posts the 25% penalty once and removes the item;
     a second `cancel_contractor_booking` returns `UNKNOWN_BOOKING`.
4. **No work-order settlement double charge:**
   - baling never creates a queued work order (`contractorOrder` is
     `status:'complete'`), and `applyFieldOperationCompletion` has no baling
     effect branch; no work-order completion ledger path runs for it.

## NAV behavior

- `scoreFarmRun` computes the terminal NAV from `computeNav(terminalState, ...)`.
  The `contractor_expense` posting reduces `cash` (hence NAV) exactly once; a
  live booked liability is included in `outstandingObligationsCents` so NAV is
  not overstated before Night settlement.
- The hire never creates a `hay` inventory lot, so NAV cannot be inflated by a
  phantom feed asset. If the farmer later produces hay via `manage_forage`,
  `baleForage` mints a real `hay` inventory lot with provenance and value; NAV
  already sees that lot through the ordinary inventory valuation.
- `provider`/`no-op` comparability is unaffected: state hashes remain stable
  because `scheduled`, ledger, reputation and `programsState.funds` are
  canonical persisted fields.

## Findings escalated

- CB-AUD-08 (Low): the `hire_contractor_crew` marker is stored in
  `programsState.funds`; not a settlement/NAV bug, but a state-hygiene gap.
- CB-AUD-04 (Medium): the crew-day reservation is dropped at the same
  settlement that posts the charge; the ledger is correct, the capacity state
  is not.
