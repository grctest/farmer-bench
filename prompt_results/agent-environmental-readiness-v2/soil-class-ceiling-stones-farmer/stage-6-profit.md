# Stage 6 — Profit

**Verdict: INHERENT CEILING IS REAL; MANAGEMENT-PAYOFF PROOF IS MISSING.**

- The class cap is unavoidable: A+ 1.0 through C 0.72 (`soil-grading.ts:21-27`) multiply yield potential at every planting (`crop-completion.ts:750, 947-949`), so two otherwise identical fields settle differently by grading alone. Stone pass costs, bruise dockage, harvester damage and compaction drag are all posted to real ledger/quality state (`crop-completion.ts:1735-1776, 2447-2460`).
- Because the ceiling is inherent, profit differences come from avoiding compounding damage (working wet ground, leaving stones, relying on stale lime). The stale-lime channel is unreachable in one season (stage 5) and the wet-ground uplift is under-driven (stage 3), so the agent's practical levers are class recognition, stone picking and avoiding wet fieldwork.
- No published fixed-seed season attributes profit to grading awareness. `docs/reference/scripted-year-baseline.json` seed 1 is unprofitable (`profitCents: -20105289`); root `README.md:3-5` disclaims it as an AI evaluation. **Source-verified from committed artifacts; no runtime probe run here.**

Design intent: `lat.md/design-decisions.md#Evidence over claims`; `lat.md/enterprise-economics.md#Varieties and soil grading`.
