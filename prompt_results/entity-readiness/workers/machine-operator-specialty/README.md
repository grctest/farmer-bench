# Machine operator — agentic readiness audit (index)

**Overall verdict: Partially functional.** Technical support: partial in source (runtime unprobed). Economic result (separate): not established by source-only audit.

Evidence classes: all material claims are **source-verified** (`file:line`) unless marked **committed-artifact** or **historical**. **runtime-probed: none.** No public-dispatcher probe, `bun test`, check chain or live model provider was run (no operator authorization); dispatcher success is **not runtime-probed**. Seed/ruleset/opening scenario/horizon: not applicable (no runtime evidence used).

## Stage documents

| Stage | Topic | Verdict |
|---|---|---|
| 1 | Identity, role and reachability | Fully functional |
| 2 | Best and worst working conditions and assignment | Partially functional |
| 3 | Skill, qualification and training | Fully functional |
| 4 | Scheduling, capacity and fatigue | Partially functional |
| 5 | Task assignment, review and delegation | Partially functional |
| 6 | Payroll, morale and retention | Partially functional |
| 7 | Safety, PPE and health | Partially functional |
| 8 | Performance, coaching and autonomy | Partially functional |
| 9 | Engine hours, service intervals and condition | Fully functional |
| 10 | Cold start, winter lay-up, fuel reserve and trafficability | Partially functional |
| 11 | Combine setup, header scope and harvest losses | Fully functional |
| 12 | Contractor fallback when capacity is short | Partially functional |
| 13 | Failure modes, economics, invariants and repeatability | Not verifiable beyond source |

## Supporting documents

- `findings-and-fixes.md` — severity-ranked findings with exact fixes and positive/negative regressions.
- `verification.md` — method, evidence classes, verified symbols, stale/absent citations.

## Top findings

1. MO-01 (Low) — `labor-management.ts` (American) does not exist; British module is live hiring authority.
1. MO-02 (High) — Night −12 recovery is conditional; a working/overtime operator may not recover.
1. MO-03 (Medium) — Pay settles to `wagesPayableCents`; cash only via `pay_payroll`.
