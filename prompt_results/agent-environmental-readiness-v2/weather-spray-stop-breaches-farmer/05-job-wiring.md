# Stage 5 — Job wiring

Question: are stops enforced inside the actual spray loop?

## What works

- **source-verified** `src/farmbench/engine/scheduler/index.ts#strictStopRuleBreach` checks the order's stop rule against the seeded weather, and `pauseOnStopRuleBreach` pauses the order; both are consulted at dispatch (line 1083) and activation (line 1424).
- **source-verified** completion pricing in `applySprayWorkOrder` (`crop-operations.ts:1200-1255`) applies the violation, complaint and rebook debit for a worked-through breach.
- **source-verified** `strictTicketPolicy` is stamped on an order only when the ticket policy is `strict` at creation (`src/farmbench/tools/registry-work-orders.ts:1921`, `withStrictTicketPolicy`).

## Gaps

- **source-verified** the automatic pause happens only when `order.strictTicketPolicy === true`; otherwise the breach is priced *after* the pass completes. The prompt's "[Medium] automatic stop-rule pause is opt-in (strict ticket policy) only" is confirmed.
- The pause does not stop work mid-pass: dispatch checks at order granularity, so a pass already in progress completes.

## Fix

- Make strict policy the default for spray orders with a stop rule, or pause at the next phase boundary regardless of policy while keeping the strict flag for finer checks.
