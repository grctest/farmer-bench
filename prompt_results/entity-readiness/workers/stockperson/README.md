# Stockperson — agentic readiness audit (index)

**Overall verdict: Partially functional.**

- **Technical support:** Partially functional — care/chore specialty gating, standing duties and night-work exposure are live; work-order wording and diagnostic persistence remain.
- **Economic result:** Not established — source-only; no fixed-seed 365-day run.

All material claims are **source-verified** against current `src/` unless the row is explicitly marked `committed-artifact`, `runtime-probed`, `source-only` or `historical`. This is a source-only re-run: no fixed-seed public-dispatcher probe was authorized, so seed/ruleset/opening-scenario/horizon are **not applicable** and dispatcher success is **not runtime-probed**. Source arithmetic can establish a defect but cannot claim a runtime success.

## Stage documents

| Stage | Topic | Verdict |
|---|---|---|
| 1 | [Identity, specialty definition and how the agent assigns it](stage-01-identity-specialty-definition-and-how-the-agent-assigns-it.md) | Partially functional |
| 2 | [Best and worst assignment and working conditions](stage-02-best-and-worst-assignment-and-working-conditions.md) | Partially functional |
| 3 | [Skills, certifications and training](stage-03-skills-certifications-and-training.md) | Partially functional |
| 4 | [Scheduling, capacity and duties](stage-04-scheduling-capacity-and-duties.md) | Partially functional |
| 5 | [Task assignment and review/delegation authority](stage-05-task-assignment-and-review-delegation-authority.md) | Partially functional |
| 6 | [Payroll, morale and retention](stage-06-payroll-morale-and-retention.md) | Partially functional |
| 7 | [Safety, PPE and health](stage-07-safety-ppe-and-health.md) | Partially functional |
| 8 | [Performance, coaching and autonomy](stage-08-performance-coaching-and-autonomy.md) | Partially functional |
| 9 | [Stockperson duties and interactions with herd and diagnostics](stage-09-stockperson-duties-and-interactions-with-herd-and-diagnostics.md) | Partially functional |
| 10 | [Failure modes](stage-10-failure-modes.md) | Partially functional |
| 11 | [Observation, status and the next enabling tool](stage-11-observation-status-and-the-next-enabling-tool.md) | Partially functional |
| 12 | [Economics, profit, invariants and repeatability](stage-12-economics-profit-invariants-and-repeatability.md) | Not verifiable beyond source |

## Supporting documents

- `findings-and-fixes.md` — severity-ranked findings, exact fixes, positive/negative regressions, and resolved items.
- `verification.md` — method, evidence classes, probe configuration, resolved/stale citations.

## Top findings

1. SP-05 (High) — no authorized fixed-seed run.
2. SP-01 (Medium) — work-order specialty mapping absent; care/task mapping is the live authority.
3. SP-02 (Medium) — diagnostic readings not all persisted as distinct values.

## Now-fixed items (prior gaps that no longer reproduce)

- Prior 'stockperson unbound to any operation' claim — partially fixed: `SPECIALTY_TASK_REQUIREMENTS` and `SPECIALTY_FOR_CARE_TASK` now gate chores/care tasks. _[source-verified]_
- Prior blanket Night-recovery blocker — fixed for ordinary hands. _[source-verified]_
- Disposal clearance and onboarding ramp now surface in crew observation. _[source-verified]_
