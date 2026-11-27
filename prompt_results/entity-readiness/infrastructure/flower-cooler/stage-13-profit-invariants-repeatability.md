# Stage 13 — Profit, invariants and repeatability


**Verdict: Not verifiable (source-only).**

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Invariants checked each tick | source-verified | state/invariants.ts:104,175; tick.ts:103 |
| Persisted decay memory survives tick/year | source-verified | storage-state.ts:245-247; flower-quality.ts |
| Cooler profitability | not established | no cooler asset/cost/revenue loop |

## Trace

Flower lot decay state (`lastFlowerDecayOrdinal`, `flowerQuality`) is persisted and invariant-checked, so the adjacent lot-level loop is durable. But with no cooler asset, no construction cost, no operating cost and no NAV/resale, there is no cooler economy to reconcile. **Technical support: Not functional** as specified. **Economic viability: Not verifiable**; no seed was run and no cooler margin can be attributed.

No runtime probe was performed.
