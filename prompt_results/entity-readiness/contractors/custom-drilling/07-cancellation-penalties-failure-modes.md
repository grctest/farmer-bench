# Stage 7 — Cancellation, penalties and failure modes

Run basis: see [README.md](README.md). **Not runtime-probed.**

## Verdict: Partial

The live cancellation path charges 25% of the locked cost and moves contractor standing by −3, with
no stand or crew-days minted. The named `cancellationPenaltyCents` helper, however, does not compute
25% of locked cost, and nothing stops an agent from cancelling after the enabling plant has already
completed.

## Evidence matrix

| Check | Source evidence | Class | Result |
| --- | --- | --- | --- |
| `CONTRACTOR_CANCELLATION_PCT = 0.25` | `src/farmbench/engine/contractor-capacity.ts#CONTRACTOR_CANCELLATION_PCT` | source-verified | Pass |
| `cancellationPenaltyCents` charges 25% of locked cost | `#cancellationPenaltyCents(rateCents, crewDays)` returns `round(rate × crewDays × 0.25)`; a booking's locked cost is `rate × acres`, not `rate × crewDays` | source-verified | **Fail as named** — CD-18 |
| Live cancellation charges 25% of locked cost | `src/farmbench/tools/registry/machinery.ts#cancel_contractor_booking` → `cancellationPenaltyFromCostCents(lockedCostCents)`; `src/farmbench/engine/coop-system.ts#settleBookingForfeiture` → `contractorBookingCancellationCents(item.amountCents)` | source-verified | Pass |
| Cancelling party standing drops by 3 | `settleBookingForfeiture` → `adjustReputation(..., COUNTERPARTY.contractor, -3, reason, clock)` | source-verified | Pass |
| No stand or crew-days minted | forfeiture removes the scheduled item and posts cash/payable only; no field or stand write | source-verified | Pass |
| Cash is debited, not minted | `postLedgerEntry` debit `contractor_expense` / credit `cash`, or `postUncoveredObligation` (accounts payable) | source-verified | Pass |
| Cancellation after a completed enabling plant is prevented or fully charged | no check of `effectData.bookingId` in the cancel handler; settlement of the full cost only happens at Night if the booking still exists | source-verified | **Fail** — CD-03 |
| Peak exhaustion | `CONTRACTOR_UNAVAILABLE` result (zero remaining or too few crew-days) | source-verified | Pass |
| Missing field | `UNKNOWN_FIELD` | source-verified | Pass |
| Wrong phase | `PHASE_NOT_ALLOWED` from the dispatcher | source-verified | Pass |
| Below-quote offer | `VALIDATION_ERROR` with `quotedRatePerAcre` | source-verified | Pass |
| Immediate use without `plant_field` | `ENABLING_TOOL_REQUIRED` with `enablingTool: 'plant_field'` | source-verified | Pass |
| No seed | `INSUFFICIENT_INVENTORY` from `requireSeedInventoryForPlantOrder` (`enablingTool: 'order_input'`) | source-verified | Pass |
| Cold soil | warning + lower `predictedSeedQuality`; `COLD_SEEDBED_ZERO_YIELD` only at zero predicted quality | source-verified | Pass (soft) |
| External labour disallowed | tool hidden by `availableToolsForState`; dispatcher returns `EXTERNAL_LABOR_DISABLED` | source-verified | Pass |
| Harness-survivable `RangeError` with a rebooking path | `contractorRate` throws `RangeError('CONTRACTOR_UNAVAILABLE')` at ≤ 0 remaining, but every live drill call site guards `> 0`; failures return the code plus `nextAvailableWeek` | source-verified | Pass (no uncaught RangeError found on live paths) |

## Full trace

1. **Cancel.** `cancel_contractor_booking {bookingId}` (machinery, M/A/E, external-labour gated) →
   find the scheduled item → `lockedCost = item.amountCents` →
   `penalty = cancellationPenaltyFromCostCents(lockedCost)` = `round(lockedCost × 0.25)`.
2. Cash check: `penalty > cash` → `INSUFFICIENT_FUNDS` with `borrow_operating_line`; no state change.
3. `settleBookingForfeiture`: posts the penalty (cash or accounts payable), removes the scheduled
   item, appends `CONTRACTOR_BOOKING_FORFEITED`, and `adjustReputation(..., -3)`.
4. **Lapse.** If the due booking is never enabled, `settleDueContractorBookings` defers up to three
   times and then calls the same forfeiture.
5. **Failure returns.** The hire handler returns a specific code and, for capacity failures, the
   `nextAvailableWeek` hint. `withContractorRefusalNotice` appends an actionable notice.
6. **Persistence.** The penalty posting and the standing change are ordinary state writes and survive
   the next tick; the booking id is removed from `scheduled`.

## Findings

- CD-03 (High): completed drill can be cancelled for 25%.
- CD-18 (Low): the exported penalty helper uses a different unit basis.
- CD-12 (Medium): a pending/failed plant order blocks re-use before forfeiture.
- CD-17 (Low): the 25% constant has three authorities.
