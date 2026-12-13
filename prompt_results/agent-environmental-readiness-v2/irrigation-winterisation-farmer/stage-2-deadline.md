# Stage 2 - Deadline: is the close-out window tracked and enforced?

## What works (source-verified)

- `WINTERISATION_DEADLINE_DAY = 280` is a published constant
  (`src/farmbench/engine/water-rights.ts#WINTERISATION_DEADLINE_DAY`).
- `winterisationStatus` is crop-year scoped: it counts a stamp only when
  `winterisedYearIndex === yearIndex` and `winterisedDay <= day`, and reports `overdue` once
  `day > 280` (`#winterisationStatus`).
- The deadline is enforced by the burst rule, not merely displayed: `burstPipeOutcome` requires
  `overdue`, and the Night block passes `overdue` from that status
  (`src/farmbench/engine/agronomy-field-weather.ts`).
- The close-out tool warns when booking late: `winterisation_overdue:complete_before_the_next_freeze`
  (`src/farmbench/tools/registry-work-orders.ts#createWinteriseIrrigationWorkOrder`), and the
  pivot-service action publishes `pivot_service_does_not_winterise` with the correct enabling
  tool when overdue (`src/farmbench/engine/water-operations.ts#servicePivot` caller).

## What is broken or missing

- The deadline is a single fixed day with no staged reminders in the observation beyond the
  alert; no `watch`/`warning` before day 280.
- Winterisation is per field and per crop year, but the fee is flat and the deadline is global;
  nothing distinguishes a field that was never irrigated this year from one with active use.
- A stamp from a later day in the same year (clock rollback) is treated as not winterised, which
  is correct, but the status does not explain why.

## How to fix

1. Add staged notices (for example day 250 watch, day 270 warning) with the enabling tool.
2. Include the year/day of the existing stamp in the status readout.
3. Keep the crop-year scoping but explain a rejected stamp (future day, prior year).
