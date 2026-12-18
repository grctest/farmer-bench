# Stage 7 — Cancellation, penalties and failure modes

Audit record: seed `farmbench-audit-trucking-2026` · ruleset `realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks · runtime not re-probed.

Stage question: is `CONTRACTOR_CANCELLATION_PCT = 0.25` charged on the locked cost, does cancelling drop contractor standing by 3, is nothing minted, and are peak exhaustion, missing field, wrong phase, below-quote, CDL/axle violation, external-labour refusal and a rebookable refusal all specific and non-destructive?

**Stage result: Partial.** The 25% forfeiture and −3 standing are correct and single-shot for one booking, and every named failure path is specific and non-destructive. The booking identity is not year-scoped, so a later rebooking can wedge settlement forever (TRK-H1) or duplicate a forfeiture notice (TRK-H2); cancellation is also dispatcher-gated on external labour while still advertised (TRK-M7).

## Evidence matrix

| Claim | Evidence class | Source symbol | Verdict |
|---|---|---|---|
| Cancellation rate is 25% | source-verified | `contractor-capacity.ts#CONTRACTOR_CANCELLATION_PCT = 0.25` (line 123); mirrored `coop-system.ts#CONTRACTOR_BOOKING_CANCELLATION_PCT` (line 723) | Pass |
| Penalty is 25% of the locked cost | source-verified | `contractor-capacity.ts#cancellationPenaltyFromCostCents` (496-500) → `#cancellationPenaltyCents` (480-491); `coop-system.ts#contractorBookingCancellationCents` (728-733); `machinery.ts#cancel_contractor_booking` (2006) | Pass |
| Cancel posts the penalty (cash or payable) exactly once and removes the booking | source-verified | `coop-system.ts#settleBookingForfeiture` (740-816); `machinery.ts` (1992-2035) | Pass |
| Cancel drops contractor standing by 3 | source-verified | `settleBookingForfeiture` `adjustReputation(COUNTERPARTY.contractor, -3)` (787-814) | Pass |
| No grain, cash or crew-days are minted | source-verified | Forfeiture debits `contractor_expense` and credits cash (or books a payable); no inventory or pool credit | Pass |
| A cancelled hire leaves no phantom delivery receivable | source-verified | Only the `contractor_booking` scheduled item is removed; no receivable/inventory is created by the hire (hire-contractor 641-678; coop-system 1393-1454) | Pass |
| Peak exhaustion is specific and non-destructive | source-verified | `bookContractor` typed refusal (418-435); handler returns `CONTRACTOR_UNAVAILABLE` with a notice and unchanged farm state (558-579, 726-746) | Pass |
| Missing field is specific | source-verified | `hire-contractor.ts` `UNKNOWN_FIELD` (285-288) | Pass |
| Wrong phase is specific | source-verified | Dispatcher `PHASE_NOT_ALLOWED` with `lockedUntilPhase` (`tools.md` contract; dispatcher 1170-1192) | Pass |
| Below-quote rate is specific | source-verified | `hire-contractor.ts` (586-601, 756-771) | Pass |
| CDL/axle violations block the real delivery, not the hire | source-verified | `registry-work-order-activation.ts` (533-629): `REGULATORY_BLOCK`, `AXLE_FROST_LIMIT`, `PAYLOAD_EXCEEDED`, `GVW_BREACH` | Pass |
| External labour disallowed refuses cleanly | source-verified | `availableToolsForState` hides the hire (registry.ts 1071); dispatcher returns `EXTERNAL_LABOR_DISABLED` for gated tools (1194-1207) | Pass |
| A harness-survivable refusal plus a rebooking path exists | source-verified | Typed results are returned, not thrown; the refusal notice names `get_contractor_market`. No `RangeError` is surfaced by the booking path (TRK-L6). | Pass with caveat |
| Repeating a booking/forfeiture cycle in a later year is safe | source-verified | Booking id excludes the year (`hire-contractor.ts` 615-621); settlement dedupes on `NOTICE-CONTRACTOR-BOOKING-<id>` (coop-system 1154-1155); forfeiture notice is a literal id (796) | Fail (TRK-H1, TRK-H2) |
| Cancellation is reachable whenever a booking exists | source-verified | `cancel_contractor_booking` is advertised without the external-labour predicate but refused by the dispatcher when external labour is off (`tool-codes.ts` 94-100; dispatcher 1194-1207) | Fail (TRK-M7) |

## Full trace

- **Public tool/action and schema.** `cancel_contractor_booking` (`machinery`, action `cancel_booking`, phase `M/A/E`), args `bookingId`/`booking_id`/`id`.
- **Registration and availability predicate.** One entry at order 72.5; no `available` predicate; dispatcher includes it in `EXTERNAL_LABOR_GATED_TOOLS`.
- **Handler.** `cancel_contractor_booking` (`machinery.ts` 1992-2035) → `settleBookingForfeiture` (`coop-system.ts` 740-816).
- **Engine mutation.** Ledger debit of the penalty; scheduled item removed; notice appended; contractor standing −3.
- **Scheduler/Night caller.** Also reached from `settleDueContractorBookings` on missed window, stale booking or exhausted deferrals (`coop-system.ts` 1162-1215, 1273-1280).
- **Persisted state and invariants.** Booking removal and the ledger/standing writes are committed atomically by the dispatcher; the notice id must be unique (`invariants.ts` 1394-1397).
- **Observation/alert.** `CONTRACTOR_BOOKING_FORFEITED` notice names the service enabling tool and the 25% figure; observation publishes `cancellationPenaltyCents` per booking.
- **Ledger/NAV settlement.** At cancellation NAV moves by +lockedCost − penalty relative to the booked state (the obligation is released and 25% paid): a 25% net loss against the pre-booking NAV.
- **Exact source symbols.** `CONTRACTOR_CANCELLATION_PCT`, `cancellationPenaltyCents`, `cancellationPenaltyFromCostCents`, `settleBookingForfeiture`, `contractorBookingCancellationCents`, `cancel_contractor_booking`, `EXTERNAL_LABOR_GATED_TOOLS`.
- **Evidence class.** source-verified. No runtime probe.

## Stage findings

- **TRK-H1 (High)** — reused booking ids silently disable settlement.
- **TRK-H2 (High)** — reused booking ids duplicate forfeiture/expiry notice ids.
- **TRK-M7 (Medium)** — cancellation can be unreachable while it is advertised.

## Stage verdict

The penalty mechanics are correct and non-minting for one booking. Identity reuse across years is the failure: a booking can become permanently unsettled or a second forfeiture can violate the notice-uniqueness invariant.
