# Stage 5 — Job wiring

Question: are stops enforced inside the actual spray loop?

## What works

- **source-verified** `src/farmbench/engine/scheduler/index.ts#strictStopRuleBreach`
  (`:618-638`) checks the order's stop rule against the seeded weather, and
  `#pauseOnStopRuleBreach` (`:640-651`) pauses it as `paused_weather` with reason
  `STOP_RULE_BREACHED`. The check runs at dispatch (`:1071-1083`), at activation
  (`:1418-1437`) and on each working tick before slots are claimed.
- **source-verified** completion pricing in `applySprayWorkOrder`
  (`src/farmbench/engine/crop-operations.ts:1220-1302`) applies the violation, complaint and
  rebook debit for a worked-through breach.
- **source-verified** `strictTicketPolicy` is stamped on an order only when the ticket policy
  is `strict` at creation (`src/farmbench/tools/registry-work-orders.ts:145-164`, `:2306`).

## Gaps

- **source-verified** the automatic pause happens only when
  `order.strictTicketPolicy === true`; otherwise the breach is priced *after* the pass
  completes (F1). `strictPolicyFromInput` defaults to `advisory`
  (`src/farmbench/tools/registry-work-orders.ts:127-143`), and passing `strict: true` for label
  reasons also turns on the strict ticket requirements because the same helper reads it.
- **source-verified** the stop rule itself is optional, so an order can carry no rule at all
  (N8).
- **source-verified** the pause is evaluated at tick granularity: a pass that completes within
  one tick is never held, and the breach is only priced at completion.
- **source-verified** a paused order needs `resume_work_order` after the window or the cutoff
  changes; the emitted notice names `reschedule` as the enabling tool
  (`src/farmbench/engine/scheduler/index.ts:1075-1082`).

## Fix

- Make strict policy the default for spray orders with a stop rule, or pause at the next phase
  boundary regardless of policy while keeping the flag for finer checks.
- Derive a default stop rule from the label.
- Check the stop before hours are charged within a tick, not only between ticks.

## Evidence labels

**source-verified** = read in this checkout; **runtime-probed** = none (static audit).
