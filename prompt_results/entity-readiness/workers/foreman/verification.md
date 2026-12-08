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

## Enhancement pass

Re-verified from current source (no runtime probe, no lat CLI, no dispatcher probe):

- FOR-01 Confirmed - `engine/worker-performance.ts:61-77` (`delegationQuality` over all lifecycled tasks), `:85-99` (`taskReviewScore`), `engine/delegation.ts:41,285-298` (override gate).
- FOR-02 Confirmed - `tools/registry/labor.ts:1170-1181` (`managerId` default owner), `:1183-1194` (standing supervisor also injected), `engine/delegation.ts:668-706` (`delegateWorkOrder` default).
- FOR-03 Confirmed - `engine/worker-performance.ts:191-229` has no `workerAvailable` check; `engine/delegation.ts:319-321` refuses with `MANAGER_EXHAUSTED`.
- FOR-04 Confirmed - `engine/labour-management.ts:139-145` (`foreman: 'machinery'`).
- FOR-05 Confirmed - `engine/labor-system.ts:99,212,283,487`; all four helpers remain module-private.
- NEW-01 New (Medium) - `engine/delegation.ts:442-452` auto-verifies without `canSupervise`/`supervisorAvailable`; resigned foreman seam persists (`engine/labor-system.ts:856-888`).
- NEW-02 New (Medium) - haul review branch `engine/delegation.ts:235-283` lacks the manager check present at `:312-318`.

Could not re-verify: 365-day delegated-review throughput, second-season durability, and any
runtime outcome (not re-probed).

Queries used in this pass: `grep` for `FOREMAN_SPAN_OF_CONTROL|FOREMAN_TASK_ALLOWLIST|FOREMAN_BLOCKED_OPERATIONS|FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE|foremanCanAssign|ORG_OWNER_ID`,
`taskReviewScore|delegationQuality`, and `ROLE_WAGE_BAND` over `src/farmbench`; direct reads of
`engine/delegation.ts`, `engine/worker-performance.ts`, `engine/labor-system.ts`,
`engine/labour-management.ts` and `tools/registry/labor.ts`.

Evidence-class summary for the pass: source-verified for every disposition; committed-artifact,
runtime-probed and historical none. Counts: 5 confirmed / 0 corrected / 0 invalidated / 2 new.
