# 07 — Cancellation, penalties and failure modes

## Scope

Verify `CONTRACTOR_CANCELLATION_PCT = 0.25` and `cancellationPenaltyCents` charge 25% of the
locked cost on cancellation, that −3 standing is applied to the cancelling party, that no
grain, cash or crew-days are minted, and that every guard path fails specifically and
non-destructively with a clear retry or rebooking path.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| `CONTRACTOR_CANCELLATION_PCT = 0.25` | source-verified | `engine/contractor-terms.ts#CONTRACTOR_CANCELLATION_PCT` | PASS |
| Penalty is 25% of locked cost | source-verified, runtime-probed | `contractorForfeitureCents`; probe `penalty_140000 = 35000`; booking cycle `cancelPenaltyCents: 35000`, `cashDeltaOnCancel: -35000` | PASS |
| Cancellation applies −3 standing exactly once | source-verified, runtime-probed | `coop-system.ts#settleBookingForfeiture` → `adjustReputation(..., CONTRACTOR_BOOKING_CANCEL_STANDING)`; probe 50 → 47 | PASS |
| Cancellation removes the booking and mints no grain/crew-days | runtime-probed | probe `remainingBookings: 0` after cancel; no inventory lot created | PASS |
| An unaffordable penalty is still recorded (payable), not waived | source-verified | `settleBookingForfeiture` falls back to `postUncoveredObligation` | PASS |
| Cancel tool is phase-gated M/A/E and id-gated | source-verified | `machinery.ts:2118` `cancel_contractor_booking` (phase M/A/E, `UNKNOWN_BOOKING`) | PASS |
| Lapsing (not cancelling) forfeits the same 25% / −3 | source-verified | `settleDueContractorBookings` expiry branch calls `settleBookingForfeiture`; notice `CONTRACTOR_BOOKING_EXPIRED` | PASS |
| Missed written window forfeits 25% / −3 | source-verified | `CONTRACTOR_BOOKING_WINDOW_MISSED` branch | PASS |
| 0%-capacity booking refusal is non-destructive | source-verified | `bookContractor` failure is a pure return; handler adds a notice only | PASS |
| Missing field, wrong phase, below-quote rate all return specific codes | source-verified | `UNKNOWN_FIELD`, phase filter `PHASE_NOT_ALLOWED`, `VALIDATION_ERROR { quotedRatePerAcre }` | PASS |
| No mature stand → refusal (immediate) or deferral (booked) | source-verified, runtime-probed | probe `CROP_NOT_MATURE`; booked `deferUnharvestedContractorBooking` (`CONTRACTOR_CROP_NOT_MATURE`, dueDay bumps) | PASS |
| External labour disallowed | source-verified | `availableToolsForState` filter plus `dispatcher` `EXTERNAL_LABOR_DISABLED` | PASS |
| Booking-limit ceiling fails specifically | source-verified | `BOOKING_LIMIT_EXCEEDED` when `existingBookings >= maxContractorTerms` | PASS |
| Cancellation cannot be done while external labour is disallowed | source-verified | `cancel_contractor_booking` is in `EXTERNAL_LABOR_GATED_TOOLS` | Observation only (config is static per run) |

## End-to-end trace

- **Public tool / action / schema**: `cancel_contractor_booking` (`bookingId` /
  `booking_id` / `id`), phase M/A/E, order 72.5.
- **Registration and availability predicate**: `TOOL_REGISTRY` → `availableToolsForState`;
  dispatcher `EXTERNAL_LABOR_GATED_TOOLS` (listed).
- **Handler**: `machinery.ts` inline `invoke` → `settleBookingForfeiture` →
  `contractorBookingCancellationCents`.
- **Engine mutation**: ledger debit `contractor_expense` + cash credit (or
  `postUncoveredObligation` when short), `scheduled` row removed, `adjustReputation`
  −3, notice `CONTRACTOR_BOOKING_FORFEITED`.
- **Scheduler / Night caller**: expiry branches in
  `coop-system.ts#settleDueContractorBookings` (stale >7 days, 3 deferrals, missed window).
- **Persisted state and invariants**: `state.reputation.counterparties['contractor'].score`,
  `state.ledger.postings`, `state.scheduled` pruned; `assertScheduledItems` validates
  remaining rows.
- **Observation / alert**: `observe-alerts.ts` `CONTRACTOR_BOOKING_FORFEITED`, and the
  `contractor:combine:<id>` alert naming `cancel_contractor_booking` and the exact
  forfeiture cents.
- **Ledger / NAV settlement**: `contractor_expense` debit, cash credit; NAV via
  `scoreFarmRun`.
- **Source symbols**: `engine/contractor-terms.ts#CONTRACTOR_CANCELLATION_PCT`,
  `#contractorForfeitureCents`, `#CONTRACTOR_BOOKING_CANCEL_STANDING`;
  `contractor-capacity.ts#cancellationPenaltyCents`,
  `#contractorCancellationPenaltyCents`, `#cancellationPenaltyFromCostCents`;
  `coop-system.ts#settleBookingForfeiture`, `#contractorBookingCancellationCents`;
  `machinery.ts` `cancel_contractor_booking`.

## Stage verdict

**Fully functional (source-verified, partially runtime-probed).** The 25% forfeiture, −3
standing and non-destructive refusals all work, and the forfeiture is charged from the
locked cost so an offer cannot change the term.

## Findings

None specific to this stage. (`CH-01` and `CH-05` are failure-mode gaps on the harvest
settlement path covered in stages 2 and 6.)
