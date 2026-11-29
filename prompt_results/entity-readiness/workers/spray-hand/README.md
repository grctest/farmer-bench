# Spray hand — agentic readiness audit (index)

**Overall verdict: Partially functional.**

- **Technical support:** Partially functional/strong — specialty, two certifications, exam economics, PHI/REI/buffer hard gates and drift consequences are live; cert-equivalence, advisory standard-mode conditions and cleanout persistence remain.
- **Economic result:** Not established — source-only; no fixed-seed 365-day run.

All material claims are **source-verified** against current `src/` unless the row is explicitly marked `committed-artifact`, `runtime-probed`, `source-only` or `historical`. This is a source-only re-run: no fixed-seed public-dispatcher probe was authorized, so seed/ruleset/opening-scenario/horizon are **not applicable** and dispatcher success is **not runtime-probed**. Source arithmetic can establish a defect but cannot claim a runtime success.

## Stage documents

| Stage | Topic | Verdict |
|---|---|---|
| 1 | [Identity, role and reachability](stage-01-identity-role-and-reachability.md) | Functional |
| 2 | [Best and worst working conditions and assignment](stage-02-best-and-worst-working-conditions-and-assignment.md) | Partially functional |
| 3 | [Skill, certification and training](stage-03-skill-certification-and-training.md) | Functional |
| 4 | [Scheduling, capacity and fatigue](stage-04-scheduling-capacity-and-fatigue.md) | Partially functional |
| 5 | [Task assignment, review and delegation](stage-05-task-assignment-review-and-delegation.md) | Partially functional |
| 6 | [Payroll, morale and retention](stage-06-payroll-morale-and-retention.md) | Partially functional |
| 7 | [Safety, PPE and health](stage-07-safety-ppe-and-health.md) | Partially functional |
| 8 | [Performance, coaching and autonomy](stage-08-performance-coaching-and-autonomy.md) | Partially functional |
| 9 | [Label, PHI, REI, plant-back and buffer gates](stage-09-label-phi-rei-plant-back-and-buffer-gates.md) | Functional |
| 10 | [Drift, neighbours and pollinators](stage-10-drift-neighbours-and-pollinators.md) | Partially functional |
| 11 | [Rinsate, changeover, calibration and hygiene](stage-11-rinsate-changeover-calibration-and-hygiene.md) | Partially functional |
| 12 | [Failure modes](stage-12-failure-modes.md) | Partially functional |
| 13 | [Economics, invariants and repeatability](stage-13-economics-invariants-and-repeatability.md) | Not verifiable beyond source |

## Supporting documents

- `findings-and-fixes.md` — severity-ranked findings, exact fixes, positive/negative regressions, and resolved items.
- `verification.md` — method, evidence classes, probe configuration, resolved/stale citations.

## Top findings

1. SH-06 (High) — no authorized fixed-seed run.
2. SH-02/SH-03 (Medium) — cert-equivalence and advisory standard-mode conditions.
3. SH-04/SH-05 (Medium) — conditional Night recovery and two-phase wage settlement.

## Now-fixed items (prior gaps that no longer reproduce)

- Prior missing `SPRAY_REQUIRED_CERTIFICATION`/`WPS_REQUIRED_CERTIFICATION` concern — resolved (`scheduler/index.ts:179,185,373-377`). _[source-verified]_
- Prior 'wind/rain hard-gate always' wording — refined: strict mode now hard-blocks (`field-work.ts:218`). _[source-verified]_
- Prior blanket Night-recovery blocker — fixed for ordinary hands. _[source-verified]_
