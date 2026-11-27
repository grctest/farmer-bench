# Large-crew multi-foreman farmer — agentic readiness audit (v6)

## Overall verdict

**Partially functional.** The management surface is broadly exposed: hiring, promotion, org hierarchy, rosters, delegation, review, payroll and compliance all reach current handlers and Night passes. A source-verified duplicate-notice crash on re-delegation and incomplete compliance charging remain. No runtime success is claimed.

- **Technical support:** Partial. Delegated work binds to hired hands and the scheduler owns progress; however re-delegating one work order emits a duplicate notice id that fails the next tick's invariant.
- **Economic viability:** Not demonstrated. No crew-pure profitable reference exists; committed whole-farm artifacts show a seed-1 loss, and payroll/compliance costs are only partially enforced.

## Scope

`prompts/05-large-crew-multi-foreman-farmer.md` §3 stages 1–7: hiring, org design, crew configuration, delegation, task lifecycle, payroll/compliance and outcome. Production depth is in scope only to verify delegated work completes and settles.

## Method and evidence labels

Read the prompt in full, all non-test `lat.md/*.md`, root `README.md` and `CHANGELOG.md`, then current `src/`. Prior audits consulted only after current-source analysis, as leads. Labels: **source-verified**, **committed-artifact**, **historical**; nothing runtime-probed. No tests, CLI commands, scripts, runtime probes or live providers were run.

## Severity counts

| Critical | High | Medium | Low |
|---:|---:|---:|---:|
| 1 | 2 | 0 | 0 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Hiring | Partially functional | [stage-1-hiring.md](stage-1-hiring.md) |
| 2 Org design | Partially functional | [stage-2-org-design.md](stage-2-org-design.md) |
| 3 Crew configuration | Partially functional | [stage-3-crew-configuration.md](stage-3-crew-configuration.md) |
| 4 Delegation | Partially functional | [stage-4-delegation.md](stage-4-delegation.md) |
| 5 Task lifecycle | Partially functional | [stage-5-task-lifecycle.md](stage-5-task-lifecycle.md) |
| 6 Payroll and compliance | Partially functional | [stage-6-payroll-and-compliance.md](stage-6-payroll-and-compliance.md) |
| 7 Outcome | Not verifiable | [stage-7-outcome.md](stage-7-outcome.md) |

## Top open issues

1. CRE-01 — re-delegation emits `NOTICE-DELEGATED-WO-<id>` with no unique-id guard, crashing the next tick.
2. CRE-02 — a never-filed employment obligation draws no Night penalty.
3. CRE-03 — no crew-pure profitable reference.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
