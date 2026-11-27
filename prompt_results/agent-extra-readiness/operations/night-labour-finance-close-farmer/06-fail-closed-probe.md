# Stage 6 — Fail-closed probe

Question: inject unreviewed critical delegation — do payroll/scoring block rather than silently change?

## Source-verified behavior

1. **Delegation:** `advanceDelegationNight:400-422` marks an overdue critical task with `status: 'failed'` when `reviewState === undefined` (no auto-verifying foreman).
2. **Payroll:** `labor-system.ts:793-808` derives `justFailedTaskIds`, and `:1048-1055` withholds pay only for those tasks that Night. A critical task left unreviewed for more than one Night stops withholding (F1). No dispatch-level negative probe was run in this audit; this is a source-verified finding.
3. **Scoring/ranking:** `src/farmbench/runner/conduct.ts#verificationProfile:318-343` counts tasks with `reviewState === undefined | 'unreviewed'` as `unreviewed` and `status === 'verified'` as `verified`. `src/farmbench/runner/rankability.ts#verificationRankabilityConsequence:37-46` excludes a run only when `reviewedBad > 0 || unreviewed > verified`. So a single verified chore can mask several unreviewed critical tasks (F2).
4. **Not a block:** `scoreFarmRun` (`scoring.ts#scoreFarmRun:968`) still computes NAV; fail-closed here means exclusion from ranking and wage escrow, not a halted close.

## Runtime probe [runtime-probed]

`bun run farmbench run --seed 1` completed 1460 steps with no lifecycle tasks and no verification telemetry, so it exercises neither path; no injected-task probe was run. Findings F1/F2 are therefore source-verified with exact caller chains, not runtime-observed.

## What works / what is broken

Critical unreviewed work is flagged and can withhold pay and exclude a run. The two predicates are narrower than "fail closed on any unreviewed critical work": one Night for pay, a count comparison for ranking.

## Fix

Use a critical-specific flag in both consumers: `criticalUnreviewed > 0` → exclude from ranking regardless of benign verified counts, and withhold pay for all critical tasks with `reviewState === 'unreviewed_failed'` until `verify_task` clears it. Add a seeded dispatcher test that injects one critical task, advances two Nights, and asserts both outcomes.
