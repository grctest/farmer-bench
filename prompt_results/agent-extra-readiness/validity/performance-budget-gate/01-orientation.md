# Stage 1 — Orientation

Intent: `lat.md/validity.md#Calibration and performance` and `#Performance profile evidence` promise that budgets, a committed p95 baseline and a calibration gate feed a publish/no-publish decision.

## What the agent can see

| Claim | Class | Evidence |
|---|---|---|
| Budgets are published | source-verified | `src/farmbench/validity/performance.ts#PERFORMANCE_BUDGETS:33-48` — 6 labels with `maxMs`. |
| A committed p95 baseline exists | source-verified | `performance.ts#PERFORMANCE_BASELINE:500-513`, `toleranceMultiplier: 3`, 7 expected p95s. |
| Profiles carry machine metadata | source-verified | `performance.ts#PerformanceProfile:210-220`, `runPerformanceProfile:486-496`. |
| Gates decide publication | source-verified | `src/farmbench/validity/gates.ts#validityReleaseReport:250-259` — `publishable = results.every(pass)`; V1–V10 only. |
| Public facet exposes budgets/baseline | source-verified (negative) | `src/farmbench/public/ops-validity.ts:1-47` exports evidence/gate helpers only; zero `performance.ts` imports. |

## Works
The docs are internally consistent about *what* the numbers are: `lat.md/validity.md:25` lists the same limits as `PERFORMANCE_BUDGETS`, and the p95 list matches `PERFORMANCE_BASELINE`.

## Broken / missing for an agent
- No observation, status tool or public-facet export surfaces a budget, the baseline, or a breach. A planning agent must read source to discover them.
- `ValidityEvidence` (`gates.ts:151-166`) has no performance or calibration-acceptance field, so the agent cannot supply one even if it wanted to.

## Fix
Export a read-only `performanceBudgetStatus()` from `src/farmbench/public/ops-validity.ts` returning `PERFORMANCE_BUDGETS`, `PERFORMANCE_BASELINE`, and the latest checks; add a `get_performance_budget` observation field. Add a `v11` performance section to `ValidityEvidence`.
