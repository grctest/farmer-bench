# Stage 7 — Profit (Not verifiable)

Turnover cash flows are real in source, but persona profitability needs an authorized counterfactual.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Settled | Pass | source-verified | cull receipts, replacement cost, inventory/receivables and cash post once; `scoreFarmRun` NAV |
| Durable | Pass | source-verified | invariants bound head/value removal and repeat buy-cull-replace cycles |
| Economical | Not verifiable | committed-artifact | lens 45 `45-cull-cow-sale-farmer` (metric nav, seed 3) in published baseline; seeds 1–3 unprofitable (`README.md:3`) |

## Trace

DC-01 lets a buyer acquire productive lactation at open-heifer price, which can distort turnover NAV; DC-02 leaves replacement pressure advisory. The committed lens shows a positive careful-vs-control delta but is not an exact disciplined-turnover counterfactual and is dated evidence.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Cash/ledger settle | source-verified | `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#scoreFarmRun` |
| Committed lens | committed-artifact | baseline lens 45 |

Finding DC-03 (low). No runtime probe.
