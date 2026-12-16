# Stage 5 - Rest and resume

Goal: orders survive a rest day when conditions permit; operator pauses do not auto-resume; stale orders cancel with honest sunk costs; the owner resumes without hiring.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `resume_work_order`, `activate_work_order`, `get_work_orders` | committed-artifact |
| Reachable | pass | resume rebinds the owner and clears the same availability/qualification gate as activation | committed-artifact |
| Executed | pass | `autoResumeDecision` state machine in the Night scheduler | source-verified (`carry-over.ts:640`) |
| Effective | **partial** | `applyResumeCancel` computes a sunk-cost booking from `context.sunkCostPerAcre` (`carry-over.ts:627,649`), but no caller supplies that field (repo-wide grep finds only the interface declaration), so auto-cancel books zero sunk cost | source-verified |
| Observable / recoverable | pass | `isPastAutoCancelThreshold` single comparator (5-day machine hold, 21-day pause cancel); operator pauses are never auto-resumed | committed-artifact |
| Settled / durable | pass | cancel path posts only what it is given; no negative state | source-verified |

## Trace

- Tools: `resume_work_order`, `activate_work_order`.
- Owner symbols: `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` (640), `#applyResumeCancel` (756); `src/farmbench/engine/scheduler/index.ts#runScheduler`.
- Persisted state: `workOrders[].status`, `pausedReason`, resume conditions.
- Invariants: closed resume-condition set; unknown keys rejected.
- Ledger: sunk-cost booking (currently zero).

## Findings

- **SOLO-02 (Low)** cancellation never books sunk cost because `sunkCostPerAcre` has no caller. See `findings-and-fixes.md`.
