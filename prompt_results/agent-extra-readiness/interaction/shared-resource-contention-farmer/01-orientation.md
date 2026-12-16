# Stage 1 - Orientation

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- The contractor readout is assembled in `src/farmbench/tools/registry/machinery/hire-contractor.ts`:
  weekly quotes via `contractorWeekQuote` (`src/farmbench/engine/contractor-capacity.ts`,
  contractor-capacity.ts:323-360), remaining capacity, regional index and
  standing factor (contractor-capacity.ts:198-234, 522-546), all published on the
  observation `contractor` slice (observe.ts:4623).
- `CONTRACTOR_SERVICE_LABELS` gives display names for discovery
  (contractor-capacity.ts:40-57), and `get_contractor_market` is the read tool
  named by refusals (hire-contractor.ts:518).
- `hire_contractor` is registered at order 72, `M/A/E`, gated by
  `externalLaborAllowed` (hire-contractor.ts:192-201).

## What is broken or missing

- The orientation slice shows remaining *percent* and a quoted rate, but not the
  absolute crew-days already booked by this farm per week; the agent must infer
  drawdown from the quote.
- Cancellation penalty is not shown before booking; the tool description
  mentions the 25% term (hire-contractor.ts:201) but the readout does not.

## Fix

- Add `bookedCrewDays`, `poolCrewDays` and `cancellationPenaltyCents` per week
  to the contractor market row so the reserve decision is fully informed.
