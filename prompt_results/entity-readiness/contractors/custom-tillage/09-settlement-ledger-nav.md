# Stage 09 — Settlement and ledger / NAV

**Verdict: Fully functional (source-verified).**
The immediate and booked paths each post one `contractor_expense` debit and one
`cash` credit for `ratePerAcre × acres`, the work-order path does not charge a
second time, and the expense and durable field change both flow into NAV via
`scoreFarmRun`. The +2 stand is applied once and persists in state.

## Evidence matrix

| Requirement | Path | Engine | Persisted state | Observation | Source symbol | Class |
|---|---|---|---|---|---|---|
| Immediate till posts once at `ratePerAcre × acres` | `hire_contractor` | `postLedgerEntry(..., contractor_expense debit, cash credit, amountCents=costCents)`; `finance.cashCents = accountBalanceCents(ledger,'cash')` | `ledger`, `finance.cashCents` | `data.costCents`, `ratePerAcre` | `hire-contractor.ts:1433-1447`; `ledger.ts#postLedgerEntry` | source-verified |
| Booked till posts once at locked cost | Night `settleDueContractorBookings` | posts `item.amountCents` to `contractor_expense`/`cash`; guarded by notice id and item removal | `ledger`, `finance.cashCents` | `CONTRACTOR_BOOKING_SETTLED` | `coop-system.ts#settleDueContractorBookings` | source-verified |
| County units / integer money | both | `ratePerAcre` is whole dimes; `costCents = round(ratePerAcre * acres)` with integer acres | — | `costCents` | `hire-contractor.ts:893` | source-verified |
| Work-order completion does not charge again | immediate | complete order is appended with no effectData/machine; scheduler skips complete orders; no second ledger entry | `state.workOrders` | — | `scheduler/index.ts`, `hire-contractor.ts` | source-verified |
| +2 honouring applied once | immediate and booked | `adjustReputation(..., COUNTERPARTY.contractor, 2, ...)` once at the end; booked path guarded by notice id + removal | `state.reputation.counterparties.contractor` | `reputationDelta: 2`, `contractorReputationScore` | `hire-contractor.ts:1486`; `coop-system.ts:1583` | source-verified |
| Expense and field change counted in NAV | `scoreFarmRun` | `computeNav` sums cash (reduced by the debit) plus `environmentalQuality` (soil strength/compaction) | terminal state | breakdown | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#computeNav`, `#environmentalQualityBreakdown` | source-verified |
| State invariant gate runs | Night close | `assertStateInvariants` includes `assertScheduledItems` (validates contractor booking rows, unique composite ids, positive amounts/quantities, known service, existing field) and `contractorCapacityPct` 0..100 | — | — | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `invariants-extra.ts#assertScheduledItems` | source-verified |
| Persists across tick and year boundary | all | ledger, finance, reputation, fields, scheduled items, programsState funds markers are all part of `FarmState`; no in-memory cache | yes | — | `FarmState` (`src/farmbench/engine/state/types.ts`) | source-verified |

## Trace

1. **Immediate path.** The handler computes `costCents = round(ratePerAcre*acres)`,
   refuses if `cashCents < costCents`, applies the till effect, posts one balanced
   `journal` entry, writes back `finance.cashCents` from the ledger balance, appends
   a complete contractor order (which the scheduler ignores because it is already
   complete), adds the current-week crew-day marker and adjusts reputation +2.
   There is no second charge in the same file or in the scheduler at completion.
2. **Booked path.** `createLaborSystem`'s Night pass calls
   `settleDueContractorBookings`. On success it applies the till effect, posts
   `item.amountCents` to `contractor_expense`/`cash`, removes the scheduled row and
   applies +2. The `noticeId` guard prevents double processing on a replayed state.
3. **NAV.** `scoreFarmRun` computes opening and terminal NAV. The `cash` drop from
   the fee lowers terminal NAV; the `environmentalQualityBreakdown` bucket prices
   soil quality and compaction (and the residue compliance bucket for lab results),
   so a durable field-state change is represented in NAV rather than vanishing into
   the expense. The `contractor_expense` ledger entry itself is not re-priced as an
   asset.
4. **Durability.** Everything that changes lives in `FarmState` (`ledger`,
   `finance`, `fields`, `reputation`, `scheduled`, `programsState.funds`,
   `workOrders`). `assertStateInvariants` runs at night close; the contractor
   booking invariant accepts the persisted row's shape. The year boundary is
   handled by `dueYearIndex` on scheduled rows and by the year-scoped seeded pool
   and marker keys.

## Findings

- None specific to this stage. Two adjacent items: F-04 (capacity release after
  settlement) and the note in Stage 07 that booked till settlement does not leave
  a `till` work-order record in `state.workOrders` (the field state, ledger and
  notice are the durable evidence).
