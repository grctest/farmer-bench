# Stage 3 — Crew configuration (v4)

## Intended behavior

`lat.md/machinery-labor.md#Worker performance and coaching` and `prompts/05-large-crew-multi-foreman-farmer.md` §3.3 require `manage_workforce` actions (`roster`/`spend_limit`/`specialty`/`certify`/`gaps`/`run_round`), autonomy policies, coaching, warnings, performance readouts, certifications and PPE, with three distinct scores (performance, reliability, work quality).

## Current state

**Works.** `src/farmbench/engine/workforce.ts` supplies `WORKER_SPECIALTIES`, `setWorkerSpecialty`, `attemptCertification`, `setSpendLimit` and standing duties; registry entries are in `src/farmbench/tools/registry/workforce.ts`, `labor-performance.ts`, `labor.ts`, `labor-payroll.ts`, `labor-training.ts`. Coaching reaches chore work quality via `gradeTaskWork(..., performance)` and `planChore` passing `skillFactor`/`performanceScore` (`src/farmbench/engine/task-assignments.ts`, v2 NEW-1 fixed). `delegationQuality` uses constant partial credit (0.6) for unreviewed `done`/`verified` work (`src/farmbench/engine/worker-performance.ts:51-64`), keeping it separate from work quality and reliability (CF-9 fixed). Foreman allowlist codes and hire-first gating are in tool descriptions (v2 NEW-2/3 fixed).

**Broken/missing.** No v3 crew-configuration defect remains in current source.

## Fix

None; preserve the three-score separation and coaching propagation with regressions.

## Verdict

Crew configuration is complete and the three scores remain distinct as designed.
