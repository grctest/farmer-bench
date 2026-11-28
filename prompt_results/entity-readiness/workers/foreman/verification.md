# Foreman — verification record (re-run 2026-11-28)

## What was verified

- Direct reads at HEAD `b22a8a34` of `delegation.ts`, `labor.ts`, `labor-system.ts`, `worker-performance.ts`, `crew-morale.ts`, `labour-management.ts`, `task-assignments.ts`, `scheduler/index.ts`, `scheduler/capacity.ts`, `workforce.ts`, `observe.ts`, `ledger.ts`, `scoring.ts`, `state/invariants.ts`, `tools/registry/labor.ts`, `labor-payroll.ts`, `labor-performance.ts`, `delegation.ts`, `tools/registry.ts`, `runner/tool-validation.ts`, `lat.md/machinery-labor.md`, `lat.md/tools.md`, `README.md`, `CHANGELOG.md`.
- Exact symbols/lines for `FOREMAN_SPAN_OF_CONTROL`, `FOREMAN_TASK_ALLOWLIST`, `FOREMAN_BLOCKED_OPERATIONS`, `foremanCanAssign`, `foremanCanAssignOrder`, `verifyTask`, `delegateWorkOrder`, `setAutonomyPolicy`, `taskReviewScore`, `coachWorker`, `warnWorker`, `moraleBand`, `resignationRisk`, `payrollPenaltyCents`, `workersCompPremiumCents`, `noShowProbFor`, `TASK_KIND_SPECS`, and the single registrations of the foreman-relevant tools.
- Git history confirming no recent fix to foreman review/span/performance code.

## What was NOT verified

- No `bun test`, no `lat check`, no full check chain, no public-dispatcher invocation, no live model provider, no fixed-seed 365-day run.
- No runtime proof of review enforcement, quit/no-show, payroll posting or year-boundary persistence.
- Prior audit folders are **historical** only.

## Evidence classification

| Class | Used for |
|---|---|
| source-verified | All stage claims and symbol citations (direct reads, 2026-11-28) |
| committed-artifact | None relied on for foreman status |
| runtime-probed | None |
| historical | Pre-existing `prompt_results/entity-readiness/**`, not used for status |

## Verdict reconciliation

Overall **Partially functional**: foreman mechanics are source-verified present (span 5, allowlist/blocklist, autonomy policy, paid wages, injury/quit gates), but failed critical review is owner-only, allowlist attribution is wrong in the prompt, private helpers are miscited, and durability/economics were not runtime-established.
