# Stage 7 — Cancellation, penalties and failure modes

**Verdict: Partial.** The 25% forfeiture and −3 standing are real and posted once, but the Night no-till skip is a free cancellation, and a cross-year booking-id collision can strand a booking forever.

## Evidence matrix

| # | Material claim | Evidence class | Source |
|---|---|---|---|
| 7.1 | `CONTRACTOR_CANCELLATION_PCT = 0.25` | source-verified | `src/farmbench/engine/contractor-capacity.ts` L123; duplicate literal `src/farmbench/engine/coop-system.ts#CONTRACTOR_BOOKING_CANCELLATION_PCT` L723 |
| 7.2 | `cancellationPenaltyCents(rate, crewDays) = round(rate × crewDays × 0.25)`; `cancellationPenaltyFromCostCents(cost) = round(cost × 0.25)` | source-verified | `contractor-capacity.ts` L480–500 |
| 7.3 | `cancel_contractor_booking` finds the persisted booking, refuses if the penalty exceeds cash, and calls `settleBookingForfeiture` | source-verified | `src/farmbench/tools/registry/machinery.ts` L1983–2037 |
| 7.4 | Forfeiture debits `contractor_expense` and credits cash when affordable, else posts an once-keyed accounts-payable obligation; it removes the booking and applies −3 standing | source-verified | `coop-system.ts#settleBookingForfeiture` L740–816; `src/farmbench/engine/finance/obligations-night.ts#postUncoveredObligation` L342–389 |
| 7.5 | Forfeiture writes no field state and mints no crew-days; it releases the held capacity by deleting the item | source-verified | `coop-system.ts` L785–815 |
| 7.6 | Honouring a booking (Night settlement) posts +2 standing once and deletes the item | source-verified | `coop-system.ts#settleDueContractorBookings` L1414–1454 |
| 7.7 | Failure paths return specific codes: `CONTRACTOR_UNAVAILABLE`, `TILLAGE_SYSTEM_CONFLICT`, `FIELD_NOT_TRAFFICABLE`, `UNKNOWN_FIELD`, `PHASE_NOT_ALLOWED`, `VALIDATION_ERROR` (below quote), `EXTERNAL_LABOR_DISABLED`, `INSUFFICIENT_FUNDS` | source-verified | `hire-contractor.ts` L285–332, L558–601, L726–788; `src/farmbench/tools/registry.ts` L1071; `dispatcher.ts` L1178–1207; `tool-codes.ts` L94–100 |
| 7.8 | The `RangeError('CONTRACTOR_UNAVAILABLE')` from `contractorRate` is guarded at every tool call site; `get_contractor_rate` catches it into a code | source-verified | `commercial-helpers.ts` L16–29; `contractor-capacity.ts` L350–353; `machinery.ts` L436–439; `foundation.ts` L957–960, L993–999; `observe-views.ts` L5600–5705; `markets.ts` L328–352 |
| 7.9 | The no-till Night skip deletes the booking with **no** 25% penalty and **no** −3 standing | source-verified | `coop-system.ts` L1247–1270 |
| 7.10 | Booking ids are `CONTRACTOR-${service}-${startDay}-${sequence}` with the sequence derived only from *currently scheduled* bookings; the Night settlement dedupes on `NOTICE-CONTRACTOR-BOOKING-${item.id}` from the persistent notices array | source-verified | `hire-contractor.ts` L615–621; `coop-system.ts` L1154–1155, L1440–1448 |
| 7.11 | Consequence of 7.10: if a booking with the same service/startDay settled in an earlier year, a new booking reusing that id is skipped forever at settlement (never charged, never applied, never expired), remaining a NAV liability until manually cancelled | source-verified (deduction from 7.10) | same |

## Full trace

- **Public tool/action and exact schema.** `cancel_contractor_booking` (`action: 'cancel_booking'`, `domain: 'machinery'`, phase `M/A/E`, args `bookingId|booking_id|id`); `hire_contractor`.
- **Registration and availability predicate.** `cancel_contractor_booking` is in `EXTERNAL_LABOR_GATED_TOOLS`; it is refused with `EXTERNAL_LABOR_DISABLED` when external labour is off.
- **Handler.** `machinery.ts` L1983–2037; `hire-contractor.ts`; `coop-system.ts`.
- **Engine mutation.** Reputation −3/+2, ledger, cash/accounts-payable, `scheduled` removal, notices.
- **Scheduler/Night caller.** `settleDueContractorBookings` (Night) for honour/expiry; the cancel tool for voluntary forfeiture.
- **Persisted state and invariants.** Booking removal, `state.reputation`, `state.ledger`, `state.finance.cashCents`, `state.obligations`/`accounts_payable`, notices.
- **Observation/alert.** `CONTRACTOR_BOOKING_FORFEITED`, `CONTRACTOR_BOOKING_EXPIRED`, `CONTRACTOR_BOOKING_WINDOW_MISSED`, `CONTRACTOR_BOOKING_DEFERRED`, `CONTRACTOR_BOOKING_SETTLED`, `CONTRACTOR_TILLAGE_CONFLICT`; the till booking alert states the penalty and the cancel/rebook tools (`observe-alerts.ts` L2898–2919).
- **Ledger/NAV.** Penalty posts once; NAV carries the booking as an obligation until it is removed.
- **Exact source symbol.** `cancellationPenaltyCents`, `settleBookingForfeiture`.
- **Evidence class.** source-verified.

## Findings

- **CT-07 (Medium)** no-till Night skip waives the cancellation term.
- **CT-08 (Medium)** cross-year booking-id reuse can strand a booking permanently.

## Assessment

Every named failure path is specific and non-destructive; no path mints crew-days or field effect on a refusal. The cancellations that matter are the two exceptions: the no-till skip (free exit from a locked term) and the notice-id collision (a booking that can never settle or expire).
