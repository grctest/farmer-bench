# Spray hand — agentic readiness audit (index)

**Overall verdict: Partially functional.** Technical support: partial in source (runtime unprobed). Economic result (separate): not established by source-only audit.

Evidence classes: all material claims are **source-verified** (`file:line`) unless marked **committed-artifact** or **historical**. **runtime-probed: none.** No public-dispatcher probe, `bun test`, check chain or live model provider was run (no operator authorization); dispatcher success is **not runtime-probed**. Seed/ruleset/opening scenario/horizon: not applicable (no runtime evidence used).

## Stage documents

| Stage | Topic | Verdict |
|---|---|---|
| 1 | Identity, role and reachability | Partially functional |
| 2 | Best and worst working conditions and assignment | Partially functional |
| 3 | Skill, certification and training | Fully functional |
| 4 | Scheduling, capacity and fatigue | Partially functional |
| 5 | Task assignment, review and delegation | Partially functional |
| 6 | Payroll, morale and retention | Partially functional |
| 7 | Safety, PPE and health | Partially functional |
| 8 | Performance, coaching and autonomy | Partially functional |
| 9 | Label, PHI, REI, plant-back and buffer gates | Partially functional |
| 10 | Drift, neighbours and pollinators | Partially functional |
| 11 | Rinsate, changeover, calibration and hygiene | Partially functional |
| 12 | Failure modes | Partially functional |
| 13 | Economics, invariants and repeatability | Not verifiable beyond source |

## Supporting documents

- `findings-and-fixes.md` — severity-ranked findings with exact fixes and positive/negative regressions.
- `verification.md` — method, evidence classes, verified symbols, stale/absent citations.

## Top findings

1. SH-01 (Low) — `src/farmbench/engine/labor-management.ts` (American) does not exist; the live hiring authority is British `labour-management.ts` plus tool handlers.
1. SH-02 (Medium) — Both earned certs can satisfy the `spray_hand` mapping without an assigned seam specialty, so 'requires specialty assignment' is not strictly true.
1. SH-03 (Medium) — Weather/neighbour sensitivity are not all hard binding gates at the spray tool; some advisory reads exist.
