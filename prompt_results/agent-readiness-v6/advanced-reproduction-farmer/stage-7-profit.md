# Stage 7 — Profit (Not verifiable)

Protocol fees, conception and births are real in source, but persona profitability needs an authorized counterfactual.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Settled | Pass | source-verified | protocol and transfer fees debited once; `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants` bound cash/NAV |
| Durable | Pass | source-verified | bounded records, unique ids, second protocol cycle allowed after completion |
| Economical | Not verifiable | committed-artifact | no assisted-reproduction lens in `docs/reference/scripted-year-baseline.json#lensCounterfactuals`; seeds 1–3 unprofitable (`README.md:3`) |

## Trace

AR-01 (schema) and AR-02 (timing) can block an agent from booking correctly timed protocols; AR-03 means sire choice cannot improve conception. Without an authorized fixed-seed assisted-vs-omitted counterfactual, neither technical support nor economic viability is proven at runtime.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Fees settle | source-verified | `advanced-reproduction.ts#scheduleSyncProtocol`, `#transferEmbryo`, `engine/ledger.ts#postLedgerEntry` |
| No counterfactual | committed-artifact | baseline lens set; `README.md:3` |

Finding AR-04 (low). No runtime probe.
