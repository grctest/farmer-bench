# Stage 5 - Repeated bookings

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- Repeated bookings in one week are bounded: each call recomputes
  `bookedCrewDays` from all persisted bookings for that week
  (hire-contractor.ts:106-146) and `bookContractor` refuses when
  `crewDays > availableCrewDays`, where
  `src/farmbench/engine/contractor-capacity.ts#contractorAvailableCrewDays`
  takes the minimum of reputation-adjusted and physically free days
  (contractor-capacity.ts:464-477).
- Reputation cannot oversell: `contractorAdjustedRemainingPct` applies standing,
  but `contractorAvailableCrewDays` caps at the physical free percentage
  (contractor-capacity.ts:445-477).
- A refusal returns `CONTRACTOR_UNAVAILABLE` with `nextAvailableWeek` verified
  by `nextWeekWithCapacityFor` to absorb the request
  (contractor-capacity.ts:418-435, 254-280), plus a notice naming
  `get_contractor_market` (hire-contractor.ts:514-518).

## What is broken or missing

- Concurrency: two dispatcher calls in the same tick both read the pre-booking
  state (the session commits state after each call, but `bookOnly` scheduled
  items are the only reservation record); if batches were ever applied against
  one snapshot, both could pass. `invokeBatch` applies calls sequentially in this
  codebase (per CHANGELOG "Batched tool calls now apply independently in order"),
  so this is a latent risk, not an observed bug.
- There is no per-enterprise fairness: a first enterprise can book the entire
  week's pool, leaving a second enterprise with `CONTRACTOR_UNAVAILABLE`.

## Fix

- If fairness matters, cap one enterprise's share of a week's pool (for example
  by enterprise id) and disclose the cap in the market readout.
