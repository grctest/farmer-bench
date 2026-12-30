# 07 — Cancellation, penalties and failure modes

**Stage verdict: Fully functional** for the cancellation/penalty/failure contract (with the offer-validation gap in stage 05 and the missing nine-week horizon in stage 04).

## Evidence matrix

| Gate | Result | Evidence class |
|---|---|---|
| `CONTRACTOR_CANCELLATION_PCT = 0.25` | Defined in `contractor-terms.ts`, re-exported by `contractor-capacity.ts` and `coop-system.ts` | source-verified |
| `cancellationPenaltyCents` / `contractorForfeitureCents` = 25% of locked cost | `Math.round(lockedCostCents * 0.25)`; `cancellationPenaltyCents` delegates; booking rows carry `cancellationPenaltyCents` | source-verified |
| Cancel via agent tool | `cancel_contractor_booking { bookingId }` finds a `contractor_booking` row and calls `settleBookingForfeiture` | source-verified |
| Unknown booking refused | `UNKNOWN_BOOKING` for non-existent id or non-contractor kind | source-verified |
| Cancelling party standing −3 | `CONTRACTOR_BOOKING_CANCEL_STANDING = -3`; applied once via `adjustReputation` in `settleBookingForfeiture` | source-verified |
| No drainage effect on cancel | `settleBookingForfeiture` never calls `contractorTileInstallEffect` or `applyFieldOperationCompletion` | source-verified |
| No cash mint on cancel | Cash is debited by the penalty (or accrued as uncovered obligation if cash short); there is no cash credit | source-verified |
| No crew-days minted | Cancellation removes the scheduled row; it writes no `hire_contractor_crew` marker | source-verified |
| One 25% charge per booking | Row is removed from `scheduled`; notice id `NOTICE-CONTRACTOR-FORFEIT-<id>` prevents replay | source-verified |
| Penalty when cash short | `postUncoveredObligation` records accounts payable instead of skipping the penalty | source-verified |
| Week-38 exhaustion | `bookContractor` refuses with `CONTRACTOR_UNAVAILABLE`; no state change beyond refusal notice | source-verified |
| Missing field | `UNKNOWN_FIELD` | source-verified |
| Wrong phase | `PHASE_NOT_ALLOWED` from dispatcher | source-verified |
| Below-quote rate | Immediate: `VALIDATION_ERROR`; tiling booking: silently ignored (F-07) | source-verified |
| External labour disallowed | `hire_contractor` absent from `availableToolsForState` and `tool.available` false | source-verified |
| Storm blowout before completion | Booked tile is installed only at settlement, so a pre-settlement storm leaves no tile to blow out; after install, the Night blowout path applies | source-verified |
| Harness-survivable `RangeError` + rebooking | `contractorRate` throws `RangeError('CONTRACTOR_UNAVAILABLE')` at ≤ 0% but all live callers guard (`contractorWeekQuote` returns 0, views guard, `tilingRatePerAcre` clamps ≥ 1, `bookContractor` checks remaining > 0 and returns the `CONTRACTOR_UNAVAILABLE` result with `nextAvailableWeek`); `get_contractor_rate` catches and maps to `CONTRACTOR_UNAVAILABLE` | source-verified |
| Rebooking path | Refusal data includes `nextAvailableWeek` (verified by `nextAvailableWeekForService`/`nextWeekWithCapacityFor`); notice points to `get_contractor_market` | source-verified |
| Lapse/deferral path | Bookings older than dueDay + 7 or past 3 deferrals expire with 25% forfeiture and −3 (`CONTRACTOR_BOOKING_EXPIRED`), missed windows forfeit (`CONTRACTOR_BOOKING_WINDOW_MISSED`) | source-verified |

## End-to-end trace

1. **Tool/action + schema:** `cancel_contractor_booking` (domain `machinery`, action `cancel_booking`, phase `M/A/E`); schema admits `bookingId`/`booking_id`/`id`. `hire_contractor` offers refusal codes listed above.
2. **Registration/availability:** phase `M/A/E`; no availability predicate beyond phase.
3. **Handler:** `cancel_contractor_booking` entry in `machineryToolEntries` (order 72.5) → `settleBookingForfeiture`; `hire_contractor` refusal branches in `hire-contractor.ts`.
4. **Engine mutation:** `settleBookingForfeiture` posts penalty to `contractor_expense`/`cash` (or `postUncoveredObligation`), removes the scheduled row, appends `CONTRACTOR_BOOKING_FORFEITED` notice, applies −3 standing. No tile effect.
5. **Scheduler/Night caller:** `settleDueContractorBookings` handles due/stale/expired/window-missed forfeiture and deferral at Night (`runNightDomainPasses`).
6. **Persisted state and invariants:** `scheduled[]` removal, `ledger`, `finance.cashCents`, `reputation.counterparties.contractor`, notice list; `assertScheduledItems` validates remaining rows.
7. **Observation/alert:** `CONTRACTOR_BOOKING_FORFEITED` notice carries reason, penalty and standing delta; `nextAvailableWeek` in refusal data; `get_contractor_market` is the enabling-tool hint for `CONTRACTOR_UNAVAILABLE`.
8. **Ledger/NAV:** penalty lowers cash (or adds `accounts_payable` obligation); no asset added; standing changes only.
9. **Exact symbols:** `CONTRACTOR_CANCELLATION_PCT`, `contractorForfeitureCents`, `cancellationPenaltyCents`, `settleBookingForfeiture`, `cancel_contractor_booking`, `contractorBookingCancellationCents`, `CONTRACTOR_BOOKING_CANCEL_STANDING`, `postUncoveredObligation`, `settleDueContractorBookings`, `nextAvailableWeekForService`.

## Notes

- Cancellation penalty uses the stored `item.amountCents` (locked cost), so a later quote change cannot change the penalty.
- The cancellation route performs no `bookContractor` call and never adds crew-day markers, so cancellation cannot be used to mint capacity.
