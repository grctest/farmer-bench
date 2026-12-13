# Stage 5 - Repeated bookings: are additional bookings bounded by the remaining pool?

## Design intent

Book the same week again; the second reservation must be limited by what the first left, not by a fresh pool.

## What the code does

- Each successful booking is a scheduled item; `bookedCrewDaysForWeek`
  (`src/farmbench/tools/registry/machinery/hire-contractor.ts:108-131`) sums them
  and `bookContractor` subtracts them from the pool
  (`src/farmbench/engine/contractor-capacity.ts:388-395`).
- There is also a hard booking-count bound:
  `FOUNDATION_BOUNDS.maxContractorTerms` produces `BOOKING_LIMIT_EXCEEDED`
  (`hire-contractor.ts:479-489`).
- Overlapping bookings for the same field/service are refused with
  `WINDOW_OVERLAP` (`:437-460`), so repeats must target different fields or windows.

## What works

Within one year, repeats are genuinely bounded: the second booking's `availableCrewDays` is computed from the pool minus everything already booked that week, including NPC demand. The count bound and overlap check prevent unbounded stacking. There is no "stale availability pointer" - the context is recomputed from state on every call, so this part of the suspicion is refuted.

## What is broken or missing

- Across a year boundary the bound can leak (F2): bookings stored for the next year are excluded from the drawdown while being quoted against the next year's pool.
- The pool is per service, so repeats in a different service are not bounded by the same pool (by design, stage 2).

## How to fix

Year-scope the drawdown (F2). For evidence, a fixed-seed probe booking the same week twice is described in stage 8.

## Runtime status

Not re-probed.
