# Stage 08 — Profit, invariants and repeatability — fertilizer-p2o5 / fertilizer-k2o

**Verdict: Not verifiable (source-only).**

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Purchase/expense posted once via ledger | source-verified | input-market.ts:764+; crop-operations.ts settlement |
| Invariants checked each tick | source-verified | state/invariants.ts:104,175 via tick.ts:103 |
| Fixed-seed profitability for this input | not established | no runtime season executed |

## Trace

- Purchase posts cash/expense once; application posts the consumed-lot expense to the `fertilizer` account and credits inventory; both survive the tick. `assertStateInvariants` validates inventory/soil bounds and fertilizer work-order product ids (state/invariants.ts:756).
- Reference basis: removal roughly 0.40 P2O5 and 0.30 K2O per corn bushel.
- **Technical support:** Partial (guard-rail gaps F-I1/F-I2). **Economic viability:** Not verifiable — no fixed-seed run quantified the yield/quality gained against purchase cost.

No runtime probe; no terminal-state claim.
