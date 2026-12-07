# Stage 7: Lifecycle aging

Confirm `financialLifecyclesNight` carries calendar-keyed lifecycle records across the boundary.

## Evidence matrix

| Property | Result | Evidence |
|---|---|---|
| Exposed | engine-internal | Night tick |
| Reachable | Yes | every Night |
| Executed | source-verified (no probe) | |
| Effective | Yes | year/day comparisons throughout |
| Observable | Yes | notices and ledger entries |
| Settled/durable | Yes | state updates persisted |
| Repeatable | Yes | once-guards by year |

## Trace

- `financialLifecyclesNight` → `advanceFinancialLifecycles(state, ctx.clock, { ecosystemPrograms })` (`finance/lifecycle-night.ts:35-39`).
- It receives the full `SimClock` and compares `clock.yearIndex`/`clock.day` for options, negotiation sessions, ecosystem records, land auctions, leases and renegotiations (`financial-lifecycle.ts:59-431`).
- Related Night modules key records by `yearIndex` too: insurance (`finance/insurance-night.ts:36, 70-71, 149-151`), transfers (`finance/transfers-night.ts:66, 237, 322-323`), tax audit (`finance/tax-audit-night.ts:49-50`).

## What works

Nothing resets a calendar-keyed record at the boundary: each lifecycle item compares the clock's year index, so a record started in year 0 remains pending in year 1. This stage is fully functional.

## What is broken or missing

No defect found in the aging keys. The ecosystem settlement reachability issue belongs to prompt 05 (F-05-1) and is out of this lens.

## Fix

None required.
