# Verification record — foreman audit

## Method

1. Read the full prompt `plan-prompt/workers-02-foreman.md` (91 lines).
2. Read all non-test Markdown directly under `lat.md/` plus root `README.md` and `CHANGELOG.md`, treating `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md` and `navigation.md` as the current implementation map. `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/` and all prior audit output folders were not consulted for status.
3. Formed all findings **source-first** from current `src/farmbench/**`: `engine/delegation.ts`, `engine/labor.ts`, `engine/labor-system.ts`, `engine/worker-performance.ts`, `engine/crew-morale.ts`, `engine/labour-management.ts`, `engine/workforce.ts`, `engine/task-assignments.ts`, `engine/tick.ts`, `engine/observe.ts`, `engine/observe-views.ts`, `engine/observe-alerts.ts`, `engine/ledger.ts`, `engine/scoring.ts`, `engine/scheduler/{index,capacity,carry-over}.ts`, `engine/finance/payroll-night.ts`, `engine/state/{foundation-seams,invariants,invariants-extra}.ts`, `tools/registry/{labor,labor-payroll,labor-performance,labor-training,delegation,workforce}.ts`, `tools/registry.ts`, `tools/registry-types.ts`, `tools/input-schema-fallbacks.ts` + `.json`, `tools/tool-codes.ts`, and `runner/dispatcher.ts`.
4. Searched callers of every named helper to distinguish live callers from advisory constants: `FOREMAN_TASK_ALLOWLIST`, `FOREMAN_BLOCKED_OPERATIONS`, `foremanCanAssign`, `FOREMAN_SPAN_OF_CONTROL`, `verifyTask`, `delegateWorkOrder`, `canSupervise`, `setAutonomyPolicy`, `taskReviewScore`, `settleWorkerPay`, `failedReviewWithholdingCents`, `moraleBand`, `resignationRisk`, `workerSkillFactor`, `rollInjury`, `noShowProbFor`, `timeOffDays`, `reviewState`. Results: span, blocklist, delegation, review-fail-closed, payroll, injury and no-show are live; the scheduler lacks the blocklist (FW-04), worker `reviewState` has no writer (FW-09), hired-worker nightly fatigue recovery is absent (FW-07), and seven of nine chore kinds have no domain consumer (FW-01).
5. Traced `TOOL_REGISTRY` (`tools/registry.ts:380`) → `providerVisibleTools`/`exportToolSchemas` (`:519-522,586-599`) → `availableToolsForState` (`:498`) → `validateToolArgs` (`runner/tool-validation.ts:39`) / `normalizeToolArgKeys` (`tools/registry-types.ts:276`) → `invokeToolCore` (`runner/dispatcher.ts:881,1154-1179,1385-1407`) → handler → engine mutation → scheduler/Night (`tick.ts:26-43,80-106`; `labor-system.ts:583-614,623-1095`) → observation (`observe.ts:1669`; `observe-views.ts:1917-1935,2114-2125`) → ledger/scoring (`ledger.ts:132,214`; `scoring.ts:813,1015-1028,1302`) → `assertStateInvariants` (`invariants.ts:89,104,698`).
6. Checked tool registration uniqueness programmatically across `src/farmbench/tools/**`: all 24 foreman-relevant tools (`hire_worker`, `promote_worker`, `fire_worker`, `assign_task`, `verify_task`, `assign_report`, `delegate_work_order`, `set_autonomy_policy`, `get_worker_performance`, `coach_worker`, `warn_worker`, `get_org_chart`, `get_task_queue`, `pay_payroll`, `set_workers_comp`, `train_worker`, `manage_workforce`, `get_hire_market`, `rest_until_fit`, `get_delegation_status`, `report_task_blocker`, `refuse_task`, `reinstruct_task`, `set_worker_schedule`) are registered exactly once; registry construction also throws on duplicate names (`registry.ts:432-441`).

## Evidence labels applied

- **source-verified**: every stage-doc trace claim and every finding, re-derived directly from current source.
- **committed-artifact**: the published reference-profitability figures (`README.md:3-5`, `CHANGELOG.md`, `lat.md/validity-evidence.md:11`) and catalog values. Used only as published values, never as proof of foreman behavior or today's runtime.
- **runtime-probed**: none. No fixed-seed public-dispatcher probe was run; operator authorization was not granted.
- **historical**: none relied upon. Prior audit folders were not consulted for current status.

## Explicitly not performed (per contract)

- No `bun test`.
- No full `bun run check` chain / lint / typecheck audit.
- No live model provider call.
- No fixed-seed public-dispatcher probe; all runtime behavior is marked **not re-probed**.
- No changes to source, tests, catalogs, configuration or `lat.md/`. Only files under `entity-readiness/workers/foreman/` were written.
- No sibling output folders touched.

## Gate summary applied to all 12 stages

| Gate | Result across stages |
|---|---|
| Exposed | Pass — one registry entry per foreman tool; duplicate names throw; generated schemas admit handler arguments and aliases; `get_hire_market` has a closed hand-written schema. |
| Reachable | Pass — `hire_worker` visible in the opening state; delegation and policy tools role/hire-gated with specific enabling tools; no caller-forged economics in wage band, market seed or comp share. |
| Executed | Pass — validation, normalization, idempotency and 3-strike locks route to real handlers; delegation, payroll and all night domain passes are wired through canonical system order. |
| Effective | Partial — role, span, payroll, review-fail-closed and guard paths are real; chore domain effects are absent (FW-01), review authority is role-based (FW-02), exam credentials are bypassable at hire (FW-03), and the scheduler lacks the blocklist (FW-04). |
| Observable and recoverable | Partial — review backlog, payroll and rejection enabling tools present; span usage, blocklist, policy and skill floors absent from observation (FW-05); worker fatigue recovery lever hidden (FW-07). |
| Settled and durable | Partial — invariant hub and balanced ledger pass source review; unpaid wages excluded from NAV liabilities (FW-08). |
| Repeatable and economical | Technical: pass for guard paths and state persistence; partial for fatigue ratchet. Economic: **Not verifiable** — no authorized probe, no foreman-specific profit measurement, and no attribution of the enterprise-wide reference to this entity. |

## Cross-check: claims disproved by source (not assumed from prior reports)

- The prompt's "without a policy `verify_task` returns `FOREMAN_NOT_AUTHORISED`" is **not** current behavior: `verifyTask` checks `canSupervise` and task-manager ownership only (`delegation.ts:211-220`), and the tool defaults the reviewer to the owner (`tools/registry/delegation.ts:72-75`). The code is emitted only by the blocklist/policy tools (FW-02).
- "`set_autonomy_policy` is the sole grant of review power" is false: the grant is `role === 'foreman'` in `canSupervise` (`delegation.ts:51-59`). The tool only configures Night auto-verification (`delegation.ts:258-281`).
- "`capacityResourcesForState` includes the foreman" is true only as hired headcount (`scheduler/capacity.ts:101`); the five-report span adds no schedulable slots — an open design caveat documented in `lat.md/scheduler.md:69`.
- "Nightly recovery through `runNightDomainPasses`" is false for hired hands: `updateWorkerDay` cannot decrease fatigue (`labor.ts:93-96`), the Night call passes 0 hours (`labor-system.ts:734-740`), and the only decrement is the `timeOffDays` branch (`:713-725`) (FW-07).
- "Certs cannot bypass the blocklist" is true: `foremanCanAssignOrder` is unconditional on manager role (`delegation.ts:475-477`), even for a foreman holding sprayer/WPS certs. The credential gap is the free exam bypass at hire (FW-03), not a blocklist bypass.
- "`postLedgerEntry` posts wages once without duplicating across the night pass" is true in the narrow sense that Night only accrues `wagesPayableCents` and only `pay_payroll` posts cash (`labor-payroll.ts:89-124`). The source defect is the missing NAV liability (FW-08), not duplicate posting.
- A 365-day foreman season is not source-proven impossible: span 5 ≤ headcount cap 10 (`delegation.ts:35`; `tools/registry/labor.ts:104-106`), threshold domain is 0..1 (`worker-performance.ts:209-215`), wage band is catalog-bounded (`labor.ts:175-189`). This is source arithmetic, not a runtime success claim.

## Project checklist note

The standing `lat check` documentation validator was invoked and returned `Check failed` with no diagnostic output. This audit wrote nothing under `lat.md/` (the contract prohibits it), so the failure is pre-existing and outside the scope of this read-only audit; it was not treated as a foreman finding and no documentation was altered to mask it.

## Final verdict

- **Overall:** Partially functional
- **Technical support:** Partially functional
- **Economic viability:** Not verifiable
- **Severity counts:** Critical 0, High 3, Medium 5, Low 1
