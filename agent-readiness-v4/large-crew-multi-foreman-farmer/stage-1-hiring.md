# Stage 1 — Hiring (v4)

## Intended behavior

`lat.md/machinery-labor.md#Hiring` and `prompts/05-large-crew-multi-foreman-farmer.md` §3.1 require `hire_worker`, hire-market depth/surge, onboarding ramp, `fire_worker`, morale/training, resignation risk and workers' comp.

## Current state

**Works (source-verified, runtime not re-probed).** `get_hire_market` exposes the candidate pool and `hire_worker` binds candidate skill when no explicit skill is declared (CF-4 fixed). Onboarding phase is derived from the day (`src/farmbench/engine/task-assignments.ts`). `resignationRisk` and `moraleBand` live in `src/farmbench/engine/crew-morale.ts:5-15` and are exposed by `get_worker_performance` (`src/farmbench/tools/registry/labor-performance.ts`). Workers' comp premium/claims are real ledger mutations (`src/farmbench/engine/labour-management.ts`, `src/farmbench/engine/labor-system.ts`).

**Broken/missing — now FIXED (CF-5).** In v3 the Night quit lottery used a fixed `QUIT_PROBABILITY` and ignored the reported risk. Current `src/farmbench/engine/labor-system.ts:727-748` computes `quitProbability = Math.max(QUIT_PROBABILITY, resignationRisk(updated.fatigue, payrollOverdue))` with `resignationRisk` imported at `:6`; late pay now changes the quit draw. Source-verified, runtime not re-probed.

## Fix

None; keep a fixed-seed regression comparing quits under late-pay vs current-pay states.

## Verdict

Hiring and resignation are live and internally consistent; the v3 risk/reporting mismatch is closed.
