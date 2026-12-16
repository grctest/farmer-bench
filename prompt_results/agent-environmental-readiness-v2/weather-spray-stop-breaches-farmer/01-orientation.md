# Stage 1 — Orientation

Question: does the agent see the spray ticket, weather stop rules and drift terms?

## What works

- **source-verified** `get_crop_protection_label` (read-only `w3ReadToolEntries`) publishes the label table, the stage ladder, buffer/rainfast/REI values and the allowed override modes from `application-constraints.ts`.
- **source-verified** `get_field_status` publishes the day's weather, work windows and the field's spray resistance/weed state, and `get_work_orders` shows each spray order's `effectData.stopRule` and `strictTicketPolicy` flag (set at creation via `withStrictTicketPolicy`).
- **source-verified** `applySprayLabelChecks` (`src/farmbench/tools/work-order-label-checks.ts`) evaluates a ticket at booking and returns blocking reasons and priced warnings.

## Gaps

- The stop-rule preview at booking is a code list (`wind`, `rain`) without the actual cutoff values versus today's forecast; the agent cannot see "would breach now".
- Drift-term multiplier for a planned ticket is not quoted before the pass.

## Fix

- `src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks`: attach
  `stopRule` cutoffs, today's `weatherForSprayStop` values and the computed breach reasons
  to the booking result.
