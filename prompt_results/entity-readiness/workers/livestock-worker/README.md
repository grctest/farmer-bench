# Livestock worker — agentic readiness audit (index)

**Overall verdict: Partially functional.** Technical support: Partially functional — role/band/specialties/standing duties/bedding welfare live; seam-vs-state wording, conditional recovery and two-phase settlement remain. Economic result: Not established — source-only; no fixed-seed 365-day run.

All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Stage documents

| Stage | Topic | Verdict |
|---|---|---|
| 1 | Identity Identity Role String And Hiring | Partially functional |
| 2 | Best Best And Worst Assignments And Working Conditions | Partially functional |
| 3 | Skills Skills Certifications And Training | Partially functional |
| 4 | Scheduling Scheduling Capacity And Standing Duties | Partially functional |
| 5 | Task Task Assignment And Review Delegation Authority | Partially functional |
| 6 | Payroll Payroll Morale And Retention | Partially functional |
| 7 | Safety Safety Ppe And Health | Partially functional |
| 8 | Performance Performance Coaching And Autonomy | Partially functional |
| 9 | Livestock Livestock Worker Duties And Interactions | Partially functional |
| 10 | Failure Failure Modes | Partially functional |
| 11 | Observation Observation Status And The Next Enabling Tool | Partially functional |
| 12 | Economics Economics Profit Invariants And Repeatability | Not verifiable beyond source |

## Supporting documents
- `findings-and-fixes.md` — severity-ranked findings with exact fixes and positive/negative regression scenarios.
- `verification.md` — method, evidence classes, probe configuration and resolved/stale citations.

## Top findings

1. LW-06 (High) — No fixed-seed 365-day public-dispatcher run was authorized. Technical support for a full season and entity-level profitability are not runtime-probed; committed reference artifacts
2. LW-03 (Medium) — Night −12 recovery is now applied to ordinary day workers: at Night `orderHours` is forced to 0, so the `orderHours === 0` gate no longer blocks a worker who worked that day. It is
3. LW-04 (Medium) — Night settles wages to `labour.wagesPayableCents` only; cash debits solely through the `pay_payroll` tool. `payrollPenaltyCents` and `workersCompPremiumCents` are quoted in `extend
