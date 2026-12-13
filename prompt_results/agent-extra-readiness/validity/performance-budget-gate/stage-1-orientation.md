# Stage 1 - Orientation

Question: does the agent see the budgets and committed baseline?

## What works

The docs publish the budgets and the baseline contract: `PERFORMANCE_BUDGETS` is described as 50 ms tick, 25 ms observation, 100 ms dispatch round, 2,000 ms catalog load, 50 ms scoring and 120,000 ms provider day, and the committed baseline adds p95 expectations (scoring 250 ms, phase commit 500 ms, archive write/verify 2,000 ms, manifest write 1,000 ms, grid night-close 100 ms, provider day 120,000 ms) with a `toleranceMultiplier` of 3 (`lat.md/validity.md:25`). `lat.md/validity.md:57` documents the profile evidence.

The source matches: `PERFORMANCE_BUDGETS` (`src/farmbench/validity/performance.ts:34-58`) has exactly those six labels, and `PERFORMANCE_BASELINE` (`performance.ts:592-606`) has `toleranceMultiplier: 3` and the seven expected p95 labels.

## What is broken

Nothing at orientation. The gap is enforcement, covered in stages 6-8.

## Fix

None.

Runtime: not re-probed.
