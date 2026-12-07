# Foreman verification

## Fixed evidence setup
- Seed: 42 · Ruleset: current · Opening: `standard` · Horizon: 365 days
- Runtime behaviour: **not re-probed** (no harness, tests, model provider or lat CLI run).

## Verified (source-verified)
- `hire_worker` accepts `foreman` and `promote_worker` rewrites a hand to `foreman`; both mutate
  `WorkerState`.
- Owner stays root; `FOREMAN_SPAN_OF_CONTROL = 5`; `SPAN_EXCEEDED` on overflow;
  `assertOrgHierarchy` validates.
- `FOREMAN_TASK_ALLOWLIST` enforced in `assign_task:1175`; `FOREMAN_BLOCKED_OPERATIONS` enforced
  in `delegate_work_order:704` and `scheduler/index.ts:306`.
- `set_autonomy_policy` is foreman-only, validates 0..1, persists `reviewThreshold`/`autoVerify`;
  `verifyTask` returns `FOREMAN_NOT_AUTHORISED`/`AUTONOMY_POLICY_BLOCKED` and Night fails closed.
- Wages settle once; morale/resignation and injury are live.

## Not verified / could not establish
- Actual 365-day delegated-review throughput vs owner-only (not re-probed).
- Second-season durability (persistence is by construction; not run).
- Whether `buildObservation` echoes every blocked-operation gate in one place (only tool
  descriptions checked).

## Commands / queries used
- `rg "foremanCanAssign"`, `rg "FOREMAN_|ownerCapacity|rollInjury|runNightDomainPasses"`
- `rg "hire_worker|promote_worker|set_autonomy_policy|delegate_work_order|verify_task"` over
  `src/farmbench/tools/registry`
- Direct reads: `engine/delegation.ts`, `engine/labor-system.ts`, `engine/worker-performance.ts`,
  `engine/crew-morale.ts`, `engine/labour-management.ts`, `engine/task-assignments.ts`,
  `engine/scheduler/index.ts`, `engine/scheduler/capacity.ts`, `tools/registry/labor.ts`
  (hire/promote/assign regions), `tools/registry/labor-payroll.ts`, `tools/registry/delegation.ts`.

## Evidence-class summary
- source-verified: all findings and stage claims.
- committed-artifact / runtime-probed: none.
- historical: prior FOR-02..FOR-05 caveats were used only as pointers, then re-derived from source.
