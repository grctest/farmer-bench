# Logistics driver — agentic readiness audit (index)

**Overall verdict: Partially functional.** Technical support: Partially functional/strong — CDL/exemption, payload/axle/GVW, unified queue and fuel reserve are enforced; conditional recovery and two-phase settlement remain. Economic result: Not established — source-only; hired-haul kept separate from CONTRACTOR hauling.

All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Stage documents

| Stage | Topic | Verdict |
|---|---|---|
| 1 | Identity Role String And Hiring | Partially functional |
| 2 | Best And Worst Assignment And Working Conditions | Functional |
| 3 | Skills Certifications And Training | Functional |
| 4 | Scheduling Capacity Queue Wait And Fuel | Partially functional |
| 5 | Task Assignment And Review Delegation Authority | Partially functional |
| 6 | Payroll Morale And Retention | Partially functional |
| 7 | Safety Ppe And Health | Functional |
| 8 | Performance Coaching And Autonomy | Partially functional |
| 9 | Driver Duties And Interactions With Bins Elevators And Buyers | Partially functional |
| 10 | Failure Modes | Partially functional |
| 11 | Observation Status And The Next Enabling Tool | Partially functional |
| 12 | Economics Profit Invariants And Repeatability | Not verifiable beyond source |

## Supporting documents
- `findings-and-fixes.md` — severity-ranked findings with exact fixes and positive/negative regression scenarios.
- `verification.md` — method, evidence classes, probe configuration and resolved/stale citations.

## Top findings

1. LG-06 (High) — No fixed-seed 365-day public-dispatcher run was authorized. Technical support for a full season and entity-level profitability are not runtime-probed; committed reference artifacts
2. LG-03 (Medium) — Night −12 recovery is now applied to ordinary day workers: at Night `orderHours` is forced to 0, so the `orderHours === 0` gate no longer blocks a worker who worked that day. It is
3. LG-04 (Medium) — Night settles wages to `labour.wagesPayableCents` only; cash debits solely through the `pay_payroll` tool. `payrollPenaltyCents` and `workersCompPremiumCents` are quoted in `extend
