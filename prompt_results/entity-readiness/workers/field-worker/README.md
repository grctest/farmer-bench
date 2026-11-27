# Field worker — agentic readiness audit (index)

**Overall verdict: Partially functional.** Technical support: the field role, wage band, skill floor, onboarding ramp, fatigue/pay, soil-test latency and crew tools are all present in current source, but several documented couplings are inaccurate and no runtime probe was authorized. Economic result: **not established** — source-only; no fixed-seed 365-day run was performed.

Evidence classes: every material claim is **source-verified** (traced to `file:line`) unless explicitly marked **committed-artifact** or **historical**. **runtime-probed: none.** Seed/ruleset/opening scenario/horizon: not applicable (no runtime evidence used).

## Stage documents

| Stage | Topic | Verdict |
|---|---|---|
| 1 | Identity, role string and hiring | Partially functional |
| 2 | Best and worst assignments and working conditions | Partially functional |
| 3 | Skills, certifications and training | Partially functional |
| 4 | Scheduling, capacity and fatigue: the 14-day ramp | Partially functional |
| 5 | Task assignment and review/delegation authority | Partially functional |
| 6 | Payroll, morale and retention | Partially functional |
| 7 | Safety, PPE and health | Partially functional |
| 8 | Performance, coaching and autonomy | Partially functional |
| 9 | Field-worker duties and interactions | Partially functional |
| 10 | Failure modes | Partially functional |
| 11 | Observation, status and the next enabling tool | Partially functional |
| 12 | Economics, profit, invariants and repeatability | Not verifiable beyond source |

## Supporting documents
- `findings-and-fixes.md` — FW-01 … FW-07 with severity, exact fix and positive/negative regression scenarios.
- `verification.md` — method, evidence classes, verified symbols, stale/absent citations.

## Top findings
1. FW-04 (High) — conditional nightly fatigue recovery.
2. FW-07 (High) — no runtime probe; profitability unestablished.
3. FW-02 (Medium) — 1.5× vague multiplier is not part of ramp capacity.
