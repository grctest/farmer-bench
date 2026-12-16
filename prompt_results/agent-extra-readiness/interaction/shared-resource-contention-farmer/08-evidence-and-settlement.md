# Stage 8 - Evidence and settlement

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; committed-artifact: lat.md; runtime-probed: none.

## What works

- Bookings are persisted as scheduled items and settled on the absolute day
  `yearIndex*365 + day`, with notices deduplicated by id and stale bookings
  expired after 7 days or 3 deferrals with a 25% forfeiture and 3 standing
  points (`lat.md/finance-night.md#Night and work-order wiring`, source:
  `src/farmbench/engine/coop-system.ts#settleDueContractorBookings`).
- The pool bound is deterministic and replayable: every draw is on the
  `contractors` stream keyed by year, week and service
  (contractor-capacity.ts:154-160, 185-191).
- Under a fixed seed, re-running the same calls against the same opening state
  yields the same `bookedCrewDays`, quote and refusal - a scripted driver can
  therefore assert boundedness without a model.

## What is broken or missing

- No committed probe or test artifact asserts "bookings never exceed the pool"
  or "penalty equal across enterprises"; the reference year does not exercise
  contractor contention.
- The settlement forfeiture is in a different module from the quote, so a
  regression in either would not be caught by one check.

## Fix

- Add a scripted probe (fixed seed) that books the same service to exhaustion for
  two enterprises, then cancels both, asserting pool-bounded crew-days and equal
  forfeiture; publish it under the contractor test suite rather than as a
  one-off.
