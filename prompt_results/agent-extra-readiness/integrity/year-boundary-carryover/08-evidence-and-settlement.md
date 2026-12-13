# Stage 8 - Evidence and settlement

Does a fixed-seed 365-day year show TTL, caps, holds and ages intact, or do they reset at the boundary?

## Source-level evidence (runtime not re-probed)

- TTL, machine hold, overdue days and resume windows are all derived from `absoluteRunDay`, which is continuous across `yearIndex` (`calendar.ts:94-102`), and the Night pass supplies both coordinates (`scheduler/index.ts:2280-2360`).
- The overdue bump is capped by a persisted counter (`overdueBumps < OVERDUE_BUMP_CAP`), not by a per-year budget, so it cannot reset or exceed the cap at the boundary.
- Lifecycle expiries compare year-then-day with persisted year indexes (stage 7), and rent renegotiations use absolute days.
- The observation exposes `pausedDays`, `machineHoldRemainingDays`, `overdueDays`, `overdueBumps`, `bumpCap`, `autoCancelDays` and `windowOpen` (`observe.ts:3140-3156`), so the agent's view does not reset either - except the legacy-order alert noted in `Y-03`.
- The hub bounds the carried records (`assertWorkOrders`, `invariants.ts:835-964`), so carryover state is validated at every boundary.

## What is missing for a fully evidenced claim

- No `--seed 1` boundary-crossing season was executed (overnight rules), and a standard one-year attempt can only just cross the boundary before the horizon holds the clock (`Y-02`). The decisive probe is a multi-year run: pause an order near day 363, hold a machine, let an order go overdue, sleep across the boundary, then diff `pausedDays`, `overdueBumps`, `machineHoldRemainingDays` and lifecycle statuses - expected: monotonic growth, bump at most 7, hold released after 5 days.
- `Y-01` (legacy no-year fallback) and `Y-03` (alert year fallback) are the only reset-shaped code paths found.

## Verdict

Carryover and its caps are source-verified as absolute-day keyed and boundary-safe for current state. Runtime not re-probed (environment restriction, not a source finding).
