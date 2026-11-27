# Stockperson — agentic readiness audit (index)

**Overall verdict: Partially functional.** Technical support: partial in source (runtime unprobed). Economic result (separate): not established by source-only audit.

Evidence classes: all material claims are **source-verified** (`file:line`) unless marked **committed-artifact** or **historical**. **runtime-probed: none.** No public-dispatcher probe, `bun test`, check chain or live model provider was run (no operator authorization); dispatcher success is **not runtime-probed**. Seed/ruleset/opening scenario/horizon: not applicable (no runtime evidence used).

## Stage documents

| Stage | Topic | Verdict |
|---|---|---|
| 1 | Identity, specialty definition and how the agent assigns it | Partially functional |
| 2 | Best and worst assignment and working conditions | Partially functional |
| 3 | Skills, certifications and training | Partially functional |
| 4 | Scheduling, capacity and duties | Partially functional |
| 5 | Task assignment and review/delegation authority | Partially functional |
| 6 | Payroll, morale and retention | Partially functional |
| 7 | Safety, PPE and health | Partially functional |
| 8 | Performance, coaching and autonomy | Partially functional |
| 9 | Stockperson duties and interactions with herd and diagnostics | Partially functional |
| 10 | Failure modes | Partially functional |
| 11 | Observation, status and the next enabling tool | Partially functional |
| 12 | Economics, profit, invariants and repeatability | Not verifiable beyond source |

## Supporting documents

- `findings-and-fixes.md` — severity-ranked findings with exact fixes and positive/negative regressions.
- `verification.md` — method, evidence classes, verified symbols, stale/absent citations.

## Top findings

1. SP-01 (High) — `stockperson` has no `SPECIALTY_FOR_OPERATION` entry; it gates care tasks only, so 'work-order binding by specialty' is unsupported.
1. SP-02 (Medium) — BCS/FEC/quarantine/movement diagnostics are documented but not all backed by distinct state writes.
1. SP-03 (High) — Night −12 recovery is conditional and night-work exposure adds fatigue.
