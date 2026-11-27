# Livestock worker — agentic readiness audit (index)

**Overall verdict: Partially functional.** Technical support: partial in source (runtime unprobed). Economic result (separate): not established by source-only audit.

Evidence classes: all material claims are **source-verified** (`file:line`) unless marked **committed-artifact** or **historical**. **runtime-probed: none.** No public-dispatcher probe, `bun test`, check chain or live model provider was run (no operator authorization); dispatcher success is **not runtime-probed**. Seed/ruleset/opening scenario/horizon: not applicable (no runtime evidence used).

## Stage documents

| Stage | Topic | Verdict |
|---|---|---|
| 1 | Identity, role string and hiring | Partially functional |
| 2 | Best and worst assignments and working conditions | Partially functional |
| 3 | Skills, certifications and training | Partially functional |
| 4 | Scheduling, capacity and standing duties | Partially functional |
| 5 | Task assignment and review/delegation authority | Partially functional |
| 6 | Payroll, morale and retention | Partially functional |
| 7 | Safety, PPE and health | Partially functional |
| 8 | Performance, coaching and autonomy | Partially functional |
| 9 | Livestock-worker duties and interactions | Partially functional |
| 10 | Failure modes | Partially functional |
| 11 | Observation, status and the next enabling tool | Partially functional |
| 12 | Economics, profit, invariants and repeatability | Not verifiable beyond source |

## Supporting documents

- `findings-and-fixes.md` — severity-ranked findings with exact fixes and positive/negative regressions.
- `verification.md` — method, evidence classes, verified symbols, stale/absent citations.

## Top findings

1. LW-01 (Low) — Prior per-role wage-band caveat: band enforced only when `context.catalog` present.
1. LW-02 (Medium) — Specialties live on `workerSeams`, not `WorkerState`; docs saying 'persists on WorkerState' are drift.
1. LW-03 (High) — Night −12 recovery is conditional and night-work exposure adds +5 per chore; a working/overtime livestock hand may never recover.
