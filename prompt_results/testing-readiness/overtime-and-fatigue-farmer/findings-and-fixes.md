# Findings and fixes

Ranked by severity. Fixed setup: seed 42, current ruleset, opening scenario
"standard diversified farm", horizon 365 days. Runtime not re-probed.

No original findings; the enhancement pass adds one Low latent finding (NEW-01).

Traced behaviours, all state-derived:

1. Fatigue accumulates from hours over 8 and is shed 12 points per Night;
   availability requires `fatigue < 90` (`labor.ts:163-168,323,452-463`).
2. Unreviewed critical work is withheld from pay (`labor.ts:351-449`).
3. Onboarding inflates effective hours and reduces capacity while ramping
   (`labour-ramp.ts:87-95`; `task-assignments.ts:923-936`; `capacity.ts:339`).
4. The daily shift cap is enforced cumulatively per worker
   (`task-assignments.ts:939-951`).
5. A fatigued or unramped worker does not complete a qualified operation at
   full effect: `planChore` scales work by skill/ramp and grades quality
   (`task-assignments.ts:990-1004`).

## Summary

Critical 0 · High 0 · Medium 0 · Low 1.

## New findings (enhancement pass)

### NEW-01 (Low) - Bee-chore availability helper fails open

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/labor-system.ts#beeChoreWorkerAvailable` (`:183-192`).
- **Why:** The helper returns `true` unconditionally after checking whether any worker is available, so a farm whose whole crew is exhausted, injured, ill, absent or on leave still reports the chore as available. The preceding `some(...)` result is discarded, making the first branch dead. There is no caller in `src/farmbench` today, so the bypass is latent rather than live, but any future bee-chore dispatch trusting this helper would skip the `workerAvailable` fatigue gate.
- **Exact fix:** return the `some(...)` result; for an owner-only farm (no worker records) mirror `repair_machine` and gate on persisted owner wellbeing (`fatigue < 90`) instead of returning `true`.
- **Positive regression:** all workers at fatigue 90 -> `false`; one rested worker -> `true`.
- **Negative regression:** an owner-only farm with owner fatigue below 90 keeps the chore available (and is refused at 90), matching the repair path.

## Enhancement pass summary

| Item | Disposition |
| --- | --- |
| NEW-01 | New (Low, latent; no live caller) |

Traced behaviours 1-5 were re-verified unchanged at `labor.ts:163-168,323,452-463`,
`labor.ts:351-449`, `labour-ramp.ts:87-95` + `task-assignments.ts:923-936` +
`capacity.ts:339`, `task-assignments.ts:939-951`, and
`task-assignments.ts:962,990-1004`. No original finding was corrected or
invalidated.
