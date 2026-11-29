# Milker — agentic readiness audit (index)

**Overall verdict: Partially functional.**

- **Technical support:** Partially functional/strong — specialty mapping, 2–3× cadence and SCC/tank/withdrawal gates are live; consolidated parlour observation and seam wording remain.
- **Economic result:** Not established — source-only; no fixed-seed 365-day run.

All material claims are **source-verified** against current `src/` unless the row is explicitly marked `committed-artifact`, `runtime-probed`, `source-only` or `historical`. This is a source-only re-run: no fixed-seed public-dispatcher probe was authorized, so seed/ruleset/opening-scenario/horizon are **not applicable** and dispatcher success is **not runtime-probed**. Source arithmetic can establish a defect but cannot claim a runtime success.

## Stage documents

| Stage | Topic | Verdict |
|---|---|---|
| 1 | [Identity, specialty definition and how the agent assigns it](stage-01-identity-specialty-definition-and-how-the-agent-assigns-it.md) | Partially functional |
| 2 | [Best and worst assignment and working conditions](stage-02-best-and-worst-assignment-and-working-conditions.md) | Partially functional |
| 3 | [Skills, certifications and training](stage-03-skills-certifications-and-training.md) | Partially functional |
| 4 | [Scheduling, capacity and milking cadence](stage-04-scheduling-capacity-and-milking-cadence.md) | Partially functional |
| 5 | [Task assignment and review/delegation authority](stage-05-task-assignment-and-review-delegation-authority.md) | Partially functional |
| 6 | [Payroll, morale and retention](stage-06-payroll-morale-and-retention.md) | Partially functional |
| 7 | [Safety, PPE and health](stage-07-safety-ppe-and-health.md) | Functional |
| 8 | [Performance, coaching and autonomy](stage-08-performance-coaching-and-autonomy.md) | Partially functional |
| 9 | [Milker duties and interactions with herd, milk and machines](stage-09-milker-duties-and-interactions-with-herd-milk-and-machines.md) | Partially functional |
| 10 | [Failure modes](stage-10-failure-modes.md) | Partially functional |
| 11 | [Observation, status and the next enabling tool](stage-11-observation-status-and-the-next-enabling-tool.md) | Partially functional |
| 12 | [Economics, profit, invariants and repeatability](stage-12-economics-profit-invariants-and-repeatability.md) | Not verifiable beyond source |

## Supporting documents

- `findings-and-fixes.md` — severity-ranked findings, exact fixes, positive/negative regressions, and resolved items.
- `verification.md` — method, evidence classes, probe configuration, resolved/stale citations.

## Top findings

1. MK-05 (High) — no authorized fixed-seed 365-day run; profitability not runtime-probed.
2. MK-02 (Medium) — no consolidated parlour-crew observation of milkings/tank/SCC/withdrawal.
3. MK-03/MK-04 (Medium) — conditional Night recovery and two-phase wage settlement remain.

## Now-fixed items (prior gaps that no longer reproduce)

- Prior missing `SPECIALTY_FOR_OPERATION.milking='milker'` concern — now present (`scheduler/index.ts:254`). _[source-verified]_
- Prior 'buildObservation omits onboarding ramp' claim — fixed: `readiness.crew[].rampDaysRemaining` published (`observe-views.ts:1143`). _[source-verified]_
- Prior 'any booked order hours suppress Night recovery' claim — partially fixed: `orderHours=0` at Night. _[source-verified]_
