# Stage: recoverability

Design intent: the prompt asks that after a rejection a valid call still succeeds in the next round, and `lat.md/tools.md#Dispatcher sessions` describes the round and lock bookkeeping.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | envelopes carry codes and recovery hints. |
| Reachable | Yes | any rejected call. |
| Executed | Yes | rejections charge a round (`src/farmbench/runner/dispatcher.ts:743-753`). |
| Effective | Yes | the next distinct valid call proceeds; only `end_phase`/`end_day` are exempt from the budget (`:1017-1030`). |
| Observable/recoverable | Yes | `lockedUntilPhase` and `phaseLockRecovery` are attached to lock rejections (`:1075-1087`, `:1253-1265`). |
| Settled/durable | Yes | failure locks clear with the phase; the failure key is `name + hash(args)` (`:1069`). |
| Repeatable/economical | Yes | deterministic per phase. |

## Per-stage trace

- **Round charge:** a rejection consumes a session round unless it is a read-only call in reflection (`:749-751`).
- **Collision consequence:** with the budget already spent, every non-exempt call - including a "valid" one - returns `ROUND_BUDGET_EXHAUSTED`; recovery is `end_phase`/`end_day`, both exempt.
- **Failure lock:** the third identical failing call locks that exact key for the phase and returns `LIMIT_REACHED` with `lockedUntilPhase: 'next phase'` (`:1070-1087`, `:1250-1266`).
- **Different call:** a different tool or different args has a different key and is not locked.
- **Bankruptcy:** on a bankrupt run only `reflect` and `get_*` remain callable; mutation recovery requires ending the run (`src/farmbench/runner/invoke-guards.ts:13-20`, `dispatcher.ts:1207-1217`).
- **Ledger/NAV:** none.
- **Source symbol:** `src/farmbench/runner/dispatcher.ts#invokeToolCore`, `#rejectedToolEnvelope`.
- **Evidence class:** source-verified.

## Notes

Recoverability is phase-scoped, not immediate: after the collision the agent must end the phase (or switch to a read/reflect call) before a mutation can succeed. The 3-strike lock means the same call cannot be retried to learn its way out; a different argument set is required (F47-3 documents the code transition).
