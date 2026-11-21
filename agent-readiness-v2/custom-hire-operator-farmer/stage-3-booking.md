# Stage 3 — Booking

**Question:** can the agent quote and book work, see capacity, pay a real cancellation penalty — and can it *sell* its own hire services to neighbours?

## Intended behavior (design docs)

`lat.md/machinery-labor.md#Contractor capacity` states custom work is capacity-bounded and priced, with `bookContractor` drawing down `contractorPoolCrewDays`, `contractorQuotedRateCents` quoting, `applyContractorBookings` posting bookings, `cancellationPenaltyCents` charging late cancellation, and `reputationAdjustedContractorCapacityPct` scaling capacity by standing. The `hire_contractor` description (`src/farmbench/tools/registry/machinery.ts`:685) promises "capacity-checked via the contractor market" and a future booking with written spec terms "under the documented 25% cancellation term."

## What works now (seed 1)

- **Immediate-use hire is a real mutation.** `hire_contractor({service:'till', fieldId:'F-001'})` → `costCents: 10360`, `ratePerAcre: 259`, `crewDays: 4`, `quotedRateCents: 2589`, `effect: 'tilled'`; it posts `contractor_expense`/`cash` and appends a complete work order.
- **Future booking works and is visible as a payable.** `bookOnly:true` at day 220 → `bookingId: 'CONTRACTOR-combine_harvest-220-1'`, `quotedRatePerAcre: 736`, `lockedCostCents: 14720`, `remainingCapacityPct: 14.29`. The booking is a `contractor_booking` entry in `state.scheduled`, so it appears in `get_upcoming_obligations` and in `buildObservation.deadlines` within the near-term horizon.
- **Cancellation is real.** `cancel_contractor_booking` (`machinery.ts`:1142) returned `penaltyCents: 3680`, `cancellationPct: 0.25`, removed the scheduled item, and debited cash by 3,680c.
- **Capacity rejection is real.** An over-requested/fully-booked week returns `CONTRACTOR_UNAVAILABLE` with `nextAvailableWeek`, derived from `nextWeekWithCapacity` (`src/farmbench/engine/contractor-capacity.ts#nextWeekWithCapacity`:177).

## What is broken or missing now

1. **No sell-side booking (F2/F9, still open).** The entire contractor surface is buyer-side: the agent hires third-party capacity for its own fields. There is no `quote_custom_job`, `post_custom_offer` or `accept_custom_job` tool (probe: all ABSENT), and no neighbour-demand seam. A "custom-hire operator selling field services" cannot book a job *for* a neighbour through tools; the prompt's "used in reverse" idea has no implementation.
2. **`applyContractorBookings` is never called (F6, still open).** `src/farmbench/engine/contractor-capacity.ts#applyContractorBookings`:335 has no callers outside public barrels. `hire_contractor` calls `bookContractor` (`machinery.ts`:865, 954) which recomputes capacity as a pure function of `(seed, service, week)` (`contractor-capacity.ts#bookContractor`:265). Two bookings in the same week do not draw down a shared pool; the seasonal capacity model is stateless.
3. **`reputationAdjustedContractorCapacityPct` is dead (F6, still open).** `contractor-capacity.ts`:354 has zero callers and is not used by any tool. Good standing on the `contractor` counterparty buys no extra crew-days.
4. **Two competing cancellation models (F17, still open).** The tool uses `CONTRACTOR_SPEC_CANCELLATION_PCT` / `contractorSpecPenaltyCents` (`src/farmbench/engine/task-assignments.ts`:148, 468) = **25%** (probe: 3,680c on a 14,720c booking) and rejects any caller `cancellationPct` other than 0.25 (`machinery.ts`:837-852). The design doc cites `cancellationPenaltyCents` from `contractor-capacity.ts#cancellationPenaltyCents`:318, whose `CONTRACTOR_CANCELLATION_PCT` = **0.15** (`contractor-capacity.ts`:71). `bookContractor` even computes a 15% `cancellationPenaltyCents` into `ContractorBooking` (`contractor-capacity.ts`:293) that `hire_contractor` discards in favour of 25% (`machinery.ts`:947-948). The documented symbol is not the one that settles.
5. **Planting/drilling/spraying immediate hires are notice-only (F11, still open).** `machinery.ts`:1041 sets `effectNote = 'spray_applied'` with no field effect; `machinery.ts`:1073-1074 sets `planted_recorded`/`drilled_recorded` with no seed-based planting. The agent pays the full `contractor_expense` for a pass that changes nothing (no spray-ticket/label gate from `lat.md/compliance-trade.md#Application label checks`).
6. **Quote discovery requires executing a booking (F5, still open).** The real rate/capacity is only returned after `hire_contractor(..., bookOnly:true)` locks the booking (via `startQuote` at `machinery.ts`:907). There is no read-only quote tool, so the agent cannot comparison-shop weeks without committing.
7. **Positional booking id can collide (N1, NEW).** `bookingId = CONTRACTOR-${service}-${startDay}-${existingBookings.length + 1}` (`machinery.ts`:906). Booking #1, #2, cancelling #1, then booking again produces `...-2`, colliding with the surviving #2; `cancel_contractor_booking` then removes by first index, cancelling the wrong booking.

## Exact fixes

- Add `get_contractor_market` (read-only service + week → `contractorWeekQuote`, next-available week) and call `bookContractor` only on commit (F5).
- Persist booked crew-days per `(service, week)` on a seam; call `applyContractorBookings` and `reputationAdjustedContractorCapacityPct(remaining, contractorScore)` before the availability test (F6).
- Unify cancellation on one published constant: either have the tool call `cancellationPenaltyCents` (15%) or redefine the contract to the 25% spec constant and update `lat.md/machinery-labor.md#Contractor capacity` plus the `cancellationPenaltyCents` comment (F17).
- Reject `plant`/`drill`/`spray` in immediate-use mode with a redirect code (`ENABLING_TOOL_REQUIRED`, `enablingTool: 'plant_field'` / `spray_field`) rather than charging for a recorded-only pass (F11).
- Use a unique sequence id for bookings (e.g. a monotonic counter on the seam or `uniqueNoticeId`-style suffixing) (N1).
- Add a sell-side job seam with `post_custom_offer` / `accept_custom_job`, surfaced in observation and linked to `record_ancillary_income` (F2/F9).
