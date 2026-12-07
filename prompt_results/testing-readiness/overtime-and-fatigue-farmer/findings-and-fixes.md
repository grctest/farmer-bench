# Findings and fixes

Ranked by severity. Fixed setup: seed 42, current ruleset, opening scenario
"standard diversified farm", horizon 365 days. Runtime not re-probed.

No findings.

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

Critical 0 · High 0 · Medium 0 · Low 0.
