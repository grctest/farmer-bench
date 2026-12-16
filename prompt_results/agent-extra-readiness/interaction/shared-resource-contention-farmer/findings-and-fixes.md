# Findings and fixes - shared contractor pool and penalties

**Verdict: READY-WITH-GAPS.** The pool is physically bounded and the penalty is
one uniform 25% rule; the pool is per service, and future-year bookings are
validated against the wrong year's pool.
Evidence: source-verified; runtime-probed: none.

## High

### F1 - Next-year bookings checked against this year's pool

- Evidence: `src/farmbench/tools/registry/machinery/hire-contractor.ts`
  resolves `bookingYearIndex = startDay < clock.day ? yearIndex + 1 : yearIndex`
  (hire-contractor.ts:490-493), but `contractorContext` quotes with
  `state.clock.yearIndex` (hire-contractor.ts:137-146) and
  `bookedCrewDaysForWeek` filters to `clock.yearIndex` (hire-contractor.ts:116).
  `contractorPoolCrewDays` and `contractorBookedShare` depend on `yearIndex`
  (`src/farmbench/engine/contractor-capacity.ts`, contractor-capacity.ts:142-196).
- Impact: the capacity bound that admits a late-season booking for next year is
  not the pool that booking will consume; it can overbook next year or refuse
  bookable capacity.
- Fix: thread `bookingYearIndex` through `contractorContext`,
  `bookedCrewDaysForWeek` and `contractorWeekQuote`, and use it consistently in
  `bookContractor`'s `yearIndex` option.

## Medium

### F2 - No farm-wide shared pool across services

- Evidence: pool is keyed by `service` (contractor-capacity.ts:142-163); the
  docs describe per-service pools (`lat.md/machinery-labor.md#Contractor capacity`).
- Impact: two enterprises using different services never contend, contrary to the
  "shared crew-day pool" framing.
- Fix: document the scoping explicitly or add a cross-service weekly ceiling.

### F3 - Booked crew-days not disclosed in the market readout

- Evidence: readout publishes quotes/percent (contractor-capacity.ts:306-360;
  hire-contractor.ts quote paths); the drawdown lives only inside
  `contractorContext`.
- Fix: publish `poolCrewDays`, `bookedCrewDays` and `availableCrewDays` per week.

### F4 - Crew-days derived only from acres

- Evidence: `crewDays = max(1, ceil(acres/10))` (hire-contractor.ts:494).
- Impact: service intensity is ignored; recorded-only hauling consumes the same
  pool as combining.
- Fix: per-service crew-day rates.

## Low

### F5 - No committed contention probe

- Evidence: reference year does not exercise contractor contention
  (`docs/reference/scripted-year-baseline.json`).
- Fix: add the fixed-seed two-enterprise booking/cancellation probe described in
  stage 8.

## Verified working (not findings)

- Bookings are capped at physically free crew-days, reputation notwithstanding
  (contractor-capacity.ts:464-477).
- Overlapping same-field windows are refused (hire-contractor.ts:439-461).
- Caller-supplied cancellation percentage is rejected (hire-contractor.ts:463-478).
- Pool and NPC share are deterministic per year/week/service
  (contractor-capacity.ts:142-196).
