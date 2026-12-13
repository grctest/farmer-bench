# Stage 4 - Auto resume

Does `autoResumeDecision` resume only when conditions and bounds allow?

## What works

`autoResumeDecision` (`src/farmbench/engine/scheduler/carry-over.ts:665-774`) applies a documented decision order:

1. Requires a paused order (`TypeError` otherwise, `:669-671`).
2. Computes the pause age on absolute run days (`pausedDays`, `:376-395`) and cancels at the 21-day cap via `isPastAutoCancelThreshold` for every pausable kind (`:685-695`).
3. Holds on closed work windows (smoke/lightning/trafficability) with an enabling tool and optional `resumeAfterTick` (`:696-722`).
4. Cancels on a closed agronomic window (`:723-730`).
5. Holds on a plow obligation (`:731-738`).
6. Holds operator pauses unless `allowOperatorResume` (`:739-748`).
7. Holds on missing/unmet resume conditions (`:749-765`) and on no operator (`:766-772`).
8. Otherwise resumes (`:773`).

Live callers: the Night paused-order resume loops (`src/farmbench/engine/scheduler/index.ts:1745,1848`), the resume-plan preview `autoResumePlan` (`carry-over.ts:833-842`; `scheduler/index.ts:2396`, `registry/scheduler.ts:1475`), `activate_work_order` (`registry/scheduler.ts:391`), `get_work_order_resume` (`:1210`), and `resume_work_order` (`:1373`). Every resume entry point I found consults it.

The reason ordering is deliberate: the cap and window cancel before gates/operator checks, so a stale order cannot be kept alive by an unmet weather gate.

## What is broken or missing

- **`FB-07-05` (Low): the "operator pauses are never auto-resumed" rule has an undocumented exception.** The Night repaired-machine recovery loop filters `paused_operator` orders with `pausedReason === 'machine breakdown'` and calls `autoResumeDecision` with `allowOperatorResume: true` (`src/farmbench/engine/scheduler/index.ts:1783-1870`), resuming them once the machine is serviceable. `lat.md/scheduler.md#Carry-over and resume` says an operator pause is never auto-resumed.
- The zero-argument `TypeError` for a non-paused order is harness-classified if reached (`src/farmbench/tools/tool-codes.ts:944-958`); the tool callers pre-check `isPaused`, so it is latent.
- The pause cap uses `>= 21` while the overdue cap uses `> 21` (stage 6), two off-by-one conventions in one subsystem.

## How to fix

- Document the machine-breakdown exception, or drop `allowOperatorResume` from the automatic path and let the agent resume explicitly.
- Unify the cap boundary convention and route both through one helper.

## Evidence

- `src/farmbench/engine/scheduler/carry-over.ts:376-395,665-774,833-842`; `src/farmbench/engine/scheduler/index.ts:1745,1783-1870,2396`; `src/farmbench/tools/registry/scheduler.ts:391,1210,1373,1475`; `src/farmbench/tools/tool-codes.ts:944-958`.
- `lat.md/scheduler.md#Carry-over and resume`.
- Runtime: not re-probed.
