# Stage 7 — Reorder probe

Question: swap the pass order; does payroll or scoring change incorrectly?

## What works

- **source-verified** the top-level order cannot be silently reordered: `runTick` calls
  `validateSystemOrder` (tick.ts:180-215), which rejects any out-of-order or duplicate system
  against `CANONICAL_SYSTEM_ORDER`, and `assertSameSystemSet` rejects missing/extra names when
  the expected set is supplied (facade.endPhase does).
- **source-verified** within finance, subsystem order is fixed in `createFinanceSystem` and
  documented as hash order; within labour, `runNightDomainPasses` is a straight-line sequence.
- **source-verified** payroll depends on delegation output in the same function body (the
  `delegationNight` value is passed to the withholding computation, labor-system.ts:646-966),
  so swapping them inside the function would require editing the data flow, not just the order.

## Gaps

- A reorder *inside* `runNightDomainPasses` (e.g. performance before delegation) would not be caught by any assertion or test.

## Fix

- Add a Night-pass order test that asserts the sequence of calls (spy or a named ordered array) and that payroll withholding is computed from the post-delegation state.
