# Stage 10 — Evidence

## Fixed-seed probe

`bun /tmp/fbprobes/delegation.ts` exercised:

- vague vs specific instruction scoring (`vague` / `specific`);
- 405 record insertions → capped at 400, oldest `T-5` … newest `T-404`;
- idempotent repeat of `T-404` → one record, finance unchanged;
- 7-call task → `RangeError: delegated task T-big may contain at most 6 calls`;
- `createDelegationManager` → vague result persisted, forbidden tool rejected `DELEGATION_TOOL_FORBIDDEN`;
- rankability consequences for clean, reviewed-bad and more-unreviewed-than-verified telemetry;
- median shared helper odd/even/empty behavior;
- detection sweep with 5 probabilities (see stage 08) and invalid probability rejection.

## What could not be run

- No live model provider was invoked (as required).
- No full dispatcher worker session with a real multi-task delegation workflow was run beyond the manager probe; the manager record path was exercised on a real `createSession` session.

## Outcome

The delegation/record/sweep arithmetic and policy are live and correct. The runner delegation surface is not wired into production code (see findings).
