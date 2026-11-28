# Spray hand — agentic readiness audit (index)

**Overall verdict: Partially functional.** Technical support: Partially functional/strong — certs, label/PHI/REI/buffer, hygiene and drift consequences are live; cert-equivalence, advisory conditions, recovery and probe remain. Economic result: Not established — source-only; no fixed-seed 365-day run.

All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Stage documents

| Stage | Topic | Verdict |
|---|---|---|
| 1 | Identity Role And Reachability | Functional |
| 2 | Best And Worst Working Conditions And Assignment | Partially functional |
| 3 | Skill Certification And Training | Functional |
| 4 | Scheduling Capacity And Fatigue | Partially functional |
| 5 | Task Assignment Review And Delegation | Partially functional |
| 6 | Payroll Morale And Retention | Partially functional |
| 7 | Safety Ppe And Health | Partially functional |
| 8 | Performance Coaching And Autonomy | Partially functional |
| 9 | Label Phi Rei Plant Back And Buffer Gates | Functional |
| 10 | Drift Neighbours And Pollinators | Partially functional |
| 11 | Rinsate Changeover Calibration And Hygiene | Functional |
| 12 | Failure Modes | Partially functional |
| 13 | Economics Invariants And Repeatability | Not verifiable beyond source |

## Supporting documents
- `findings-and-fixes.md` — severity-ranked findings with exact fixes and positive/negative regression scenarios.
- `verification.md` — method, evidence classes, probe configuration and resolved/stale citations.

## Top findings

1. SH-06 (High) — No fixed-seed 365-day public-dispatcher run was authorized. Technical support for a full season and entity-level profitability are not runtime-probed; committed reference artifacts
2. SH-04 (Medium) — Night −12 recovery is now applied to ordinary day workers: at Night `orderHours` is forced to 0, so the `orderHours === 0` gate no longer blocks a worker who worked that day. It is
3. SH-05 (Medium) — Night settles wages to `labour.wagesPayableCents` only; cash debits solely through the `pay_payroll` tool. `payrollPenaltyCents` and `workersCompPremiumCents` are quoted in `extend
