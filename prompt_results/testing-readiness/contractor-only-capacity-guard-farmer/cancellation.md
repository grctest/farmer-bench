# Cancellation

The 25% forfeiture is now a single published constant and charges once; booking windows are still unguarded.

- **S** `src/farmbench/engine/contractor-capacity.ts#CONTRACTOR_CANCELLATION_PCT = 0.25` (`:102`), `#cancellationPenaltyCents` (`:440`) = `round(rate × crewDays × 0.25)`; `#cancellationPenaltyFromCostCents` applies the same rate to a locked total cost. `src/farmbench/engine/coop-system.ts#CONTRACTOR_BOOKING_CANCELLATION_PCT` is also `0.25` and `#settleBookingForfeiture` (`:501`) posts one balanced `contractor_expense`/`cash` entry, removes the scheduled item, adds a dedupe-keyed notice and docks contractor standing −3.
- **S** `src/farmbench/tools/registry/machinery.ts#cancel_contractor_booking` (`:3056`) looks the booking up by `kind:'contractor_booking'`, refuses unknown/duplicate ids, checks cash and calls `settleBookingForfeiture`; `hire_contractor` writes `amountCents: lockedCostCents` and `cancellationPenaltyCents` into the booking data (`:2404`,`:2468`).
- **R** seed-1 booking `CONTRACTOR-combine_harvest-8-1` locked 140,000¢; cancellation returned `penaltyCents:35000` (`cancellationPct:0.25`), reduced cash by exactly 35,000¢, removed the item, and a second cancel returned `UNKNOWN_BOOKING`.
- **S / R** overlapping windows are accepted: bookings `[8,15]` and `[10,17]` for the same field and service both returned `OK`; `endDay` is persisted only in `contractorSpec` (`:2424`) and the only pre-book guards are date range, cancellation term equality and a booking-count cap (`:2242–2267`). Crew-days are charged only to the *start* week (`bookedCrewDaysForWeek`, `:500`), so an overlapping booking does not draw down the overlapped week's pool. Finding CG-3 (High).
- **STALE** the earlier split-constant finding (15% engine vs 25% tool helper) no longer holds: both paths are 25% and the tool charges via `cancellationPenaltyFromCostCents`.

Verdict: cancellation itself is correct and idempotent; window exclusivity is not enforced.
