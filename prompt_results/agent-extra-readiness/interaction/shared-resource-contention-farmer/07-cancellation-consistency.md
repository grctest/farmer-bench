# Stage 7 - Cancellation consistency

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- One penalty formula: `src/farmbench/engine/contractor-capacity.ts#cancellationPenaltyCents`
  is `round(rateCents * crewDays * CONTRACTOR_CANCELLATION_PCT)` with
  `CONTRACTOR_CANCELLATION_PCT = 0.25` (contractor-capacity.ts:123, 480-491);
  `cancellationPenaltyFromCostCents` applies the same rule to a locked cost
  (contractor-capacity.ts:496-500), so enterprise, field or service cannot
  change the percentage.
- The caller cannot negotiate it: `hire_contractor` rejects any
  `cancellationPct`/`cancellation_pct` different from 0.25 with
  `VALIDATION_ERROR` and the documented term (hire-contractor.ts:463-478).
- The booking record deliberately does not carry a forfeiture value; it is
  derived from the locked cost (contractor-capacity.ts:282-293).

## What is broken or missing

- The actual forfeiture posting happens in the Night settlement
  (`src/farmbench/engine/coop-system.ts#settleDueContractorBookings`), which also
  defers unperformed work and charges a 25% forfeiture plus standing loss for
  stale/past-deferral bookings (`lat.md/finance-night.md#Night and work-order wiring`).
  This audit did not execute that path, so the *posting* is source-referenced
  rather than runtime-verified.
- A booking cancelled after partial performance may be forfeited on the whole
  locked cost; the policy for partial work is not documented in the tool.

## Fix

- Document the partial-performance rule (and if it is full forfeiture, state it
  in the tool description), and add a unit test asserting identical forfeiture
  for two enterprises' bookings of equal cost.
