# Machine operator — agentic readiness audit (index)

**Overall verdict: Partially functional.** Technical support: Partially functional/strong — operation mapping, qualification, engine hours/service, header/settings and contractor fallback are live; execution-time gates, recovery, settlement and probe remain. Economic result: Not established — source-only; no fixed-seed 365-day run.

All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Stage documents

| Stage | Topic | Verdict |
|---|---|---|
| 1 | Identity Role And Reachability | Functional |
| 2 | Best And Worst Working Conditions And Assignment | Partially functional |
| 3 | Skill Qualification And Training | Functional |
| 4 | Scheduling Capacity And Fatigue | Partially functional |
| 5 | Task Assignment Review And Delegation | Functional |
| 6 | Payroll Morale And Retention | Partially functional |
| 7 | Safety Ppe And Health | Partially functional |
| 8 | Performance Coaching And Autonomy | Partially functional |
| 9 | Engine Hours Service Intervals And Condition | Functional |
| 10 | Cold Start Winter Lay Up Fuel Reserve And Trafficability | Partially functional |
| 11 | Combine Setup Header Scope And Harvest Losses | Functional |
| 12 | Contractor Fallback When Capacity Is Short | Partially functional |
| 13 | Failure Modes Economics Invariants And Repeatability | Not verifiable beyond source |

## Supporting documents
- `findings-and-fixes.md` — severity-ranked findings with exact fixes and positive/negative regression scenarios.
- `verification.md` — method, evidence classes, probe configuration and resolved/stale citations.

## Top findings

1. MO-05 (High) — No fixed-seed 365-day public-dispatcher run was authorized. Technical support for a full season and entity-level profitability are not runtime-probed; committed reference artifacts
2. MO-02 (Medium) — Night −12 recovery is now applied to ordinary day workers: at Night `orderHours` is forced to 0, so the `orderHours === 0` gate no longer blocks a worker who worked that day. It is
3. MO-03 (Medium) — Night settles wages to `labour.wagesPayableCents` only; cash debits solely through the `pay_payroll` tool. `payrollPenaltyCents` and `workersCompPremiumCents` are quoted in `extend
