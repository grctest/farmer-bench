# Stage 8 - Evidence and settlement

## Is the reserve constraining settled work, or cosmetic?

Source evidence that it binds real dispatch:

- The reserve is resolved once per scheduler pass and converted to `crewHoursBudget`; `bookingCrewSlots` is zero when the budget is exhausted (`src/farmbench/engine/scheduler/index.ts:734-742`).
- The per-order hour share `remainingCrewHours / max(1, availableSlots + 1)` caps total progressed hours (`index.ts:830-834`).
- The same helper feeds activation gating (`src/farmbench/tools/registry-work-order-activation.ts:1027`) and herd-work chore pricing (`engine/herd-work.ts:223-226`), so it changes decisions, not just a readout.
- The capacity tool publishes `overheadReserveHours`, `overheadReserveHoursPerDay` and `availableCrewHours` from the same derivation (`tools/registry/scheduler.ts:212-285`), so the agent sees the number that binds.

## What is not proven here

- No `--seed 1` 365-day run was executed in this batch, so end-to-end evidence that the reserve changes settled outcomes across a season is **not re-probed**. The claim rests on the call graph above, not on runtime output.
- `schedulableCrewSlots` is published but not used by dispatch (F2), so any external consumer relying on it gets a different bound than the engine applies.
- `capacityTruthView.dispatchSlots` (`capacity.ts:1003-1008`) uses `boundMachineIds(...).length`/`boundOperatorIds(...).length` on arrays rather than Sets; dispatch uses Sets (`index.ts:1267-1270`). Duplicate holders would make the readout pessimistic - finding F4.

## Verdict

The reserve and slot bounds are functional and observable in the capacity tool; the truck/operator binding truth is the missing observability piece (F1).
