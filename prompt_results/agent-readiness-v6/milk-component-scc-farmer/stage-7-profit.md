# Stage 7 — Profit (Not verifiable)

Component and SCC economics are real in source, but persona profitability needs an authorized counterfactual.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Settled | Pass | source-verified | collect/settlement post cash once; `postLedgerEntry`, `scoreFarmRun`, invariants bound safe-integer milk quantities and unique lot ids |
| Durable | Pass | source-verified | repeat collect/sale cycles; `assertLivestock`, `assertStateInvariants` |
| Economical | Not verifiable | committed-artifact | lens 18 `18-milk-components-scc-farmer` (metric cash, seed 3, delta 55910, pass true) in published baseline; seeds 1–3 unprofitable (`README.md:3`) |

## Trace

MC-01 means a warm tank can be sold without a temperature block, understating the cost of warm-tank strategies; MC-03 means thresholds can drift. The committed lens shows a positive careful-vs-control cash delta, but it is dated evidence, not proof of today's runtime or of the exact premium strategy.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Cash/ledger settle | source-verified | `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#scoreFarmRun` |
| Committed lens | committed-artifact | baseline lens 18 |

Finding MC-04 (low). No runtime probe.
