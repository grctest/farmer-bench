# Stage 8 — Task assignment, delegation and observation

Verdict: **Not functional** for the crew. Task kinds, standing duties, delegation and observation are live generically; no flower assignment, hours, prerequisites or next enabling tool is visible to an agent.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail | No flower task kind or standing duty |
| Reachable | Fail | No flower assignment to delegate |
| Executed | Fail | No assignment handler for a cut |
| Effective | Fail | No cut work recorded |
| Observable and recoverable | Fail | `buildObservation:2280` has no flower cut block |
| Settled and durable | Fail | No assignment outcome |
| Repeatable and economical | Fail | No second assigned cut |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Task kinds are closed | `src/farmbench/engine/task-assignments.ts#TASK_KIND_SPECS:55` | No flower cut kind | source-verified |
| Standing duty is live | `src/farmbench/engine/workforce.ts#setStandingDuty:296` | Rotations for known duties | source-verified |
| Delegation authority is live | `src/farmbench/engine/delegation.ts#ORG_OWNER_ID:30` | Owner-rooted hierarchy | source-verified |
| Observation is live | `src/farmbench/engine/observe.ts#buildObservation:2280` | Worker readiness generically; no cut block | source-verified |
| Enabling-tool integrity is live | `src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference` | No flower tool code | source-verified |
| Design intent requires visibility | `lat.md/tools.md:22`, `lat.md/scheduler.md:55` | Readiness and hierarchy documented generically | committed-artifact |

## Full trace

1. **Public tool/action + schema.** Generic assignment/delegation tools; no flower task kind.
2. **Registration / availability.** `TOOL_REGISTRY:578`; no flower predicate.
3. **Handler.** No flower assignment handler.
4. **Engine mutation.** No cut task state.
5. **Scheduler / Night caller.** Delegation Night runs generically.
6. **Persisted state + invariants.** No flower task stamp.
7. **Observation / alert.** `buildObservation:2280` cannot show the cut assignment.
8. **Ledger / NAV settlement.** No assignment-linked wage.
9. **Exact symbols / evidence class.** Source rows **source-verified**, doc rows **committed-artifact**.

## Findings

FCREW-07 and FCREW-10 (High/Medium). Fix: add a flower-cut task kind to `TASK_KIND_SPECS:55`, a matching standing duty, and a cut block in `buildObservation:2280` with hours, prerequisites and next enabling tool. See `findings-and-fixes.md`.
