# Stage 4 - First booking

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `bookContractor` (contractor-capacity.ts:363-436) validates `crewDays` as a
  positive safe integer, resolves the week quote, computes adjusted remaining
  percentage and available crew days, and returns a locked booking at the quoted
  rate when `crewDays <= availableCrewDays` (contractor-capacity.ts:374-417).
- The offered rate is accepted only as an argument (`offeredRateCents`) and is
  never used to price the job (doc comment at contractor-capacity.ts:360-362);
  the quote derives the rate.
- The live tool path persists a reservation: `bookContractor` is called at
  hire-contractor.ts:709-717 and the result becomes a scheduled
  `contractor_booking` item with `contractorSpec` (start/end day, field, rate),
  which is what `bookedCrewDaysForWeek` reads later.
- Overlapping windows on the same field are refused with `WINDOW_OVERLAP`
  (hire-contractor.ts:439-461) and the booking count is bounded by
  `FOUNDATION_BOUNDS.maxContractorTerms` (hire-contractor.ts:479-488).

## What is broken or missing

- `crewDays = max(1, ceil(acres/10))` (hire-contractor.ts:494) is derived only
  from acres: different services with very different crew intensity book the
  same crew-days per acre.
- A booking is recorded even for `recorded_only` services (hauling/trucking),
  which is documented but means the pool can be consumed by work that never
  moves product.

## Fix

- Publish per-service crew-days-per-acre in `CONTRACTOR_SERVICE_LABELS`-style
  metadata and derive `crewDays` from it; keep recorded-only bookings disclosed
  through `recordedOnlyContractorBookingsForState`.
