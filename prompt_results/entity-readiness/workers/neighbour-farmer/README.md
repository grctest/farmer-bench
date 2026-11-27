# Neighbour farmer — agentic readiness audit (index)

**Overall verdict: Partially functional.** Technical support: partial in source (runtime unprobed). Economic result (separate): not established by source-only audit.

Evidence classes: all material claims are **source-verified** (`file:line`) unless marked **committed-artifact** or **historical**. **runtime-probed: none.** No public-dispatcher probe, `bun test`, check chain or live model provider was run (no operator authorization); dispatcher success is **not runtime-probed**. Seed/ruleset/opening scenario/horizon: not applicable (no runtime evidence used).

## Stage documents

| Stage | Topic | Verdict |
|---|---|---|
| 1 | Identity, role and reachability | Fully functional |
| 2 | Best and worst relations and assignment of trades | Partially functional |
| 3 | Standing as the gating credential, and reputation | Fully functional |
| 4 | Shared capacity, elevator slots and fatigue of capacity | Partially functional |
| 5 | Task assignment, review and delegation of trades | Partially functional |
| 6 | Payroll analogue: prices, terms and settlement | Partially functional |
| 7 | Safety, complaints and health of the relationship | Fully functional |
| 8 | Performance, coaching and autonomy | Partially functional |
| 9 | Specific duties: trade, lend/borrow and donation | Partially functional |
| 10 | Interaction with the elevator, buyer and co-op | Partially functional |
| 11 | Failure modes | Partially functional |
| 12 | Economics, invariants and repeatability | Not verifiable beyond source |
| 13 | Event-driven durability of the relationship | Partially functional |

## Supporting documents

- `findings-and-fixes.md` — severity-ranked findings with exact fixes and positive/negative regressions.
- `verification.md` — method, evidence classes, verified symbols, stale/absent citations.

## Top findings

1. NF-01 (Medium) — Shared elevator slot contention is provisional rather than a fully modelled contest between player and NPC.
1. NF-02 (Medium) — Standing-derived price/term bands are not fully enumerated in source; `communityTermsMultiplier` is a provisional multiplier.
1. NF-03 (Low) — `sensitive_crop=false` for neighbour-hansen; drift relevance comes from farm kind and 0.8 km proximity, not a sensitive-crop flag.
