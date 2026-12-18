# Stage 7 - Cancellation, penalties and failure modes

**Gate (Observable/Recoverable):** `CONTRACTOR_CANCELLATION_PCT = 0.25` and the penalty charge 25% of the locked cost; -3 standing for the cancelling party; no grain, cash or crew-days minted; each guard fails specifically (unavailable week, missing field, wrong phase, below-quote rate, no mature stand, external labour disallowed); `RangeError` is harness-survivable with a clear retry.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| 25% constant | `CONTRACTOR_CANCELLATION_PCT = 0.25` (`contractor-capacity.ts:123`); mirrored as `CONTRACTOR_BOOKING_CANCELLATION_PCT` (`coop-system.ts:720-723`) | source-verified |
| Penalty on locked cost | `cancellationPenaltyFromCostCents(locked) = round(locked*0.25)` via `cancellationPenaltyCents(locked,1)` (`contractor-capacity.ts:480-500`); used by the cancel tool (`machinery.ts:2005-2016`), Night forfeiture (`coop-system.ts:740-816`) and observation (`observe-views.ts:5493-5495`) | source-verified |
| -3 standing once | `settleBookingForfeiture` removes the item and calls `adjustReputation(COUNTERPARTY.contractor, -3, reason, clock)` (`coop-system.ts:785-815`) | source-verified |
| No grain/cash/crew minted | Forfeiture posts only the 25% expense (cash or uncovered payable) and removes the booking; no lot is created (`coop-system.ts:740-816`) | source-verified |
| Unavailable week | `CONTRACTOR_UNAVAILABLE` with `nextAvailableWeek` (`hire-contractor.ts:558-579`, `:726-747`) | source-verified |
| Missing field | `UNKNOWN_FIELD` (`:285-288`) | source-verified |
| Wrong phase | Tool phase `M/A/E`; dispatcher `PHASE_NOT_ALLOWED` | source-verified |
| Below-quote rate | `VALIDATION_ERROR` with `quotedRatePerAcre` (`:586-601`, `:756-771`) | source-verified |
| No mature stand | Immediate `CROP_NOT_MATURE` (`:846-860`); booked defers with `CONTRACTOR_CROP_NOT_MATURE` (`coop-system.ts:1060-1085`) | source-verified |
| External labour disallowed | Registry/dispatcher gate (`registry.ts:1071`; `dispatcher.ts:1190-1210`) | source-verified |
| `RangeError` survival | `contractorRate` throws only when remaining <= 0 (`commercial-helpers.ts:20-22`); booking paths guard before calling it, so the throw is a direct-call contract rather than a routine path | source-verified |
| **Cancel tool refuses when cash is short** | `cancel_contractor_booking` returns `INSUFFICIENT_FUNDS` if `penalty > cash` (`machinery.ts:2005-2016`), although `settleBookingForfeiture` can book the same penalty to `accounts_payable` (`coop-system.ts:763-783`) | source-verified |
| **Two penalty bases published** | `cancellationPenaltyCents(rateCents, crewDays)` prices `rate * crewDays * 0.25` (`contractor-capacity.ts:480-491`) while every live caller uses the locked-cost basis; the two agree only at exactly 10 acres/crew-day | source-verified |
| **Recycled booking ids and notice ids** | Booking ids reuse the smallest free sequence (`hire-contractor.ts:613-621`); settlement dedupes on `NOTICE-CONTRACTOR-BOOKING-<id>` and skips the whole item when that notice exists (`coop-system.ts:1154-1155`); deferral counters are keyed `contractor_booking_deferrals:<id>` and never cleared (`:1158-1159`, `:1216-1245`); expiry/window notices are also id-only (`:1177`, `:1205`) | source-verified |
| Non-numeric rate in book-only | `typeof rateRaw !== 'number'` leaves `offeredRate` undefined and the value is silently ignored (`hire-contractor.ts:539-545`, `:584-585`) | source-verified |

## Trace

- **Tool/schema:** `hire_contractor`, `cancel_contractor_booking`.
- **Registration/availability predicate:** machinery M/A/E; cancel has no external-labour predicate.
- **Handler:** `hireContractorToolEntry.invoke`; `cancel_contractor_booking.invoke` (`machinery.ts:1992-2035`); `settleBookingForfeiture`.
- **Engine mutation:** removes the scheduled item, posts the penalty, adjusts standing.
- **Scheduler/Night caller:** forfeiture also runs from `settleDueContractorBookings` on expiry/window miss/deferral cap (`coop-system.ts:1160-1215`).
- **Persisted state/invariants:** `scheduled[]`, `ledger`, `programsState.funds[deferralKey]`, `reputation`, `notices[]` (unique ids).
- **Observation:** booking `cancellationPenaltyCents` and the forfeit notices (`observe-alerts.ts:2909-2975`).
- **Ledger/NAV settlement:** `contractor_expense` debit / cash credit, or `postUncoveredObligation` to payable (`coop-system.ts:763-783`).
- **Exact source symbols:** `CONTRACTOR_CANCELLATION_PCT`, `cancellationPenaltyCents`, `cancellationPenaltyFromCostCents`, `contractorBookingCancellationCents`, `settleBookingForfeiture`.
- **Evidence class:** source-verified.

## Assessment

Partial. The live penalty is the documented 25% of the locked cost, the -3 hit is applied once with the booking removed, and no grain or crew-days are minted on cancellation. The weaknesses are edge handling rather than the main term: the agent tool refuses a cancellation it could settle through payable (CCH-M7); the exported two-argument penalty helper publishes a different basis than the live path (CCH-M10); recycled booking ids collide with the settlement notice/deferral guards (CCH-H8); and a non-numeric rate is silently ignored in the booking path (CCH-L7).
