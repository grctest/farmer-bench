# Stage 1 - Tool exposure

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `get_observation` (order 0, `'*'`, read-only) and `get_herd_status`,
  `get_livestock_guide`, `get_worker_performance` and the labour reads are registered in
  `src/farmbench/tools/registry/observe.ts`, `src/farmbench/tools/livestock/livestock.ts`,
  `src/farmbench/tools/registry/labor-performance.ts` and
  `src/farmbench/tools/registry/labor.ts`.
- The resolving action `husbandry_task` is registered through
  `src/farmbench/tools/livestock/registry-livestock.ts` /
  `src/farmbench/tools/registry/animal-care.ts` (the `CARE_TASKS` surface,
  care.ts:18-35).
- All are phase-appropriate and dispatcher-routed, so the persona can read readiness and act in one phase.

## What is broken or missing

- There is no single `get_readiness` tool; the agent must know to combine the observation's `readiness` slice with `get_herd_status`.
- The readiness row does not link to the tool's accepted argument enum, so the connection is implicit.

## Fix

- Include the accepted `task` values (from `CARE_TASKS`) in the readiness row or in the `husbandry_task` schema description, and name the tool per reason.
