# Stage 07 — Cancellation, penalties and failure modes

**Verdict: Fully functional (source-verified).**
The 25% forfeiture, −3 standing, once-only settlement, no-effect-on-cancel and the
list of failure paths are all implemented. No money is minted, and cancellation
leaves no field effect.

## Evidence matrix

| Requirement | Public tool / action | Handler / engine | Persisted state | Observation / alert | Source symbol | Class |
|---|---|---|---|---|---|---|
| 25% cancellation percentage | `cancel_contractor_booking`; booking response | `CONTRACTOR_CANCELLATION_PCT = 0.25`; `cancellationPenaltyCents(lockedCost)` and `contractorForfeitureCents` | — | `cancellationPct: 0.25`, `cancellationPenaltyCents` | `src/farmbench/engine/contractor-terms.ts#CONTRACTOR_CANCELLATION_PCT` | source-verified |
| Cancelling standing −3 | `cancel_contractor_booking` | `settleBookingForfeiture` → `adjustReputation(..., COUNTERPARTY.contractor, −3, ...)` once | `state.reputation` | notice `CONTRACTOR_BOOKING_FORFEITED` | `coop-system.ts#settleBookingForfeiture` | source-verified |
| Honouring standing +2 | Night settlement | `adjustReputation(..., +2, 'contractor booking honoured', clock)` once, after effect and ledger | `state.reputation` | `CONTRACTOR_BOOKING_SETTLED` | `coop-system.ts#settleDueContractorBookings` | source-verified |
| Penalty charges once, cash or payable | `cancel_contractor_booking`; Night expiry | `postLedgerEntry` (`contractor_expense` debit / `cash` credit) when affordable, else `postUncoveredObligation`; removes the scheduled item | ledger / obligations | notice says paid or unpaid | `coop-system.ts#settleBookingForfeiture` | source-verified |
| Cancel mints no field effect or crew-days | `cancel_contractor_booking` | removes scheduled item; no `applyFieldOperationCompletion`; no marker increment | scheduled item gone | `UNKNOWN_BOOKING` for missing id | `src/farmbench/tools/registry/machinery.ts` (cancel handler) | source-verified |
| Unknown booking non-destructive | `cancel_contractor_booking {bookingId}` | `UNKNOWN_BOOKING`, state unchanged | unchanged | code | machinery.ts:2118 | source-verified |
| Peak exhaustion safe | `hire_contractor` | `CONTRACTOR_UNAVAILABLE` + `nextAvailableWeek`; no state change | unchanged | notice | `#bookContractor` | source-verified |
| No-till refusal safe | `hire_contractor` | `TILLAGE_SYSTEM_CONFLICT`; `set_tillage_system` | unchanged | code + enabling tool | `hire-contractor.ts:338` | source-verified |
| Untrafficable safe | `hire_contractor` | `FIELD_NOT_TRAFFICABLE`; enabling tool | unchanged | code | `hire-contractor.ts:350` | source-verified |
| Missing field safe | `hire_contractor` | `UNKNOWN_FIELD` | unchanged | code | `hire-contractor.ts` | source-verified |
| Wrong phase safe | `hire_contractor` | `PHASE_NOT_ALLOWED` (phase M/A/E only) | unchanged | code | dispatcher | source-verified |
| Below-quote rate safe | `hire_contractor` | `VALIDATION_ERROR` | unchanged | `quotedRatePerAcre` | `hire-contractor.ts:876` | source-verified |
| External labour disallowed safe | — | `available: externalLaborAllowed`; dispatcher `EXTERNAL_LABOR_DISABLED` | unchanged | code | `registry.ts`, dispatcher | source-verified |
| Harness-survivable RangeError | `contractorRate` | throws `RangeError('CONTRACTOR_UNAVAILABLE')` at ≤0 remaining; `bookContractor` pre-checks and returns structured failure; `contractorWeekQuote` returns 0 quote | — | — | `commercial-helpers.ts#contractorRate` | source-verified |

## Trace

1. **Cancel path.** `cancel_contractor_booking` finds the `contractor_booking`
   item and calls `settleBookingForfeiture`. The penalty is
   `round(lockedCost * 0.25)`. If cash is sufficient the handler posts one ledger
   entry (`contractor_expense` debit, `cash` credit) and updates `finance.cashCents`
   from the ledger. If cash is insufficient it posts an uncovered obligation
   instead, so cancelling is never cheaper than paying. The scheduled item is
   removed and the contractor's reputation is decremented by 3 exactly once. No
   field effect, crew-days or cash are minted.
2. **Honour path.** At Night the settlement applies the till effect, then posts
   the locked cost once and increments standing by 2 once. The `noticeId` guard and
   removal of the scheduled item make a replay a no-op.
3. **Lapse paths.** Unsettled bookings past the window, past 7 days overdue, or
   after 3 cash/trafficability deferrals go through the same
   `settleBookingForfeiture` 25% path; all carry specific codes
   (`CONTRACTOR_BOOKING_EXPIRED`, `CONTRACTOR_BOOKING_WINDOW_MISSED`).
4. **Failure paths observed in handlers.**
   - `CONTRACTOR_UNAVAILABLE`: peak exhaustion / capacity too small; returns a
     crew-day-verified `nextAvailableWeek` where computable.
   - `TILLAGE_SYSTEM_CONFLICT`: no-till / strip-till.
   - `FIELD_NOT_TRAFFICABLE`: frozen/saturated ground.
   - `UNKNOWN_FIELD`: bad `fieldId`.
   - `PHASE_NOT_ALLOWED`: dispatcher phase gate.
   - `VALIDATION_ERROR`: bad acres, bad `startDay`, below-quote offer, wrong
     cancellation pct.
   - `EXTERNAL_LABOR_DISABLED`: run config.
   - `RangeError('CONTRACTOR_UNAVAILABLE')`: only reachable through direct calls
     to `contractorRate` at ≤0% remaining; the tool path returns a structured code.
   Every one of these returns the input state unchanged, so the agent can rebook.

## Findings

- No critical or high defect in this stage. F-04 (capacity release) is adjacent
  but is about rebooking after a successful settlement.
- **Note:** the Night settlement of a booked till has no `till` work-order record
  left in `state.workOrders` (unlike the immediate path). The evidence is the
  field state plus the `CONTRACTOR_BOOKING_SETTLED` notice and ledger entry; no
  double charge occurs.
