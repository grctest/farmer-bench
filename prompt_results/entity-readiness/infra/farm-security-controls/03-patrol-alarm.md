# Stage 3: Patrol and alarm

**Stage verdict: Fully functional** - evidence class **source-verified** (no runtime probe was performed in this audit).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | registered once, provider-visible |
| Reachable | PASS | availability predicate admits the action |
| Executed | PASS | handler routes to the engine writer |
| Effective | PARTIAL | engine variable changes but a dependent read is incomplete |
| Observable and recoverable | PARTIAL | status and codes exist; some next-step hint missing |
| Settled and durable | PASS | posting/invariant path present |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run was executed in this audit |

## Trace

`runSecurityPatrol` costs 1,200c and refreshes the seven-day deterrence clock; `raiseSecurityAlarm` and `investigateSecurityAlarm` (800c) turn an alarm into paid response work (`src/farmbench/engine/farm-security.ts#runSecurityPatrol`).

## Entity-specific checks

- An investigated alarm has a persisted outcome rather than only a notice.

## Findings

- No stage-specific finding beyond the pack-wide items in findings-and-fixes.md.

Back to the [pack index](../README.md).
