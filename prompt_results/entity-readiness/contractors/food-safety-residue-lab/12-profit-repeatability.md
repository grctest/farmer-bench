# Stage 12 — Profit and repeatability

**Stage verdict:** Not verifiable (no fixed-seed season was run).
**Evidence class:** source-verified arithmetic only; no runtime-probed profitability.

## 7-gate matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | Fee/fine constants and sale prices are published. |
| Reachable | Pass | A treated-season path exists: treat → wait out ticks → screen → sell. |
| Executed | Pass (static) | `runTick` advances the withdrawal clock; `run_residue_test` gates and posts. |
| Effective | Partial | The normal treated-animal path cannot produce a `RESIDUE` failure (LAB-H1), so the downside being priced is not modelled through the lab. |
| Observable / recoverable | Partial | Readouts exist; the honey sale path is broken (LAB-C2). |
| Settled / durable | Partial | Fee/fine settle once under cash sufficiency; cash-short fine evaporates (LAB-H2). |
| Repeatable / economical | Partial | The retest replay is re-rolled (LAB-M2); no fixed-seed 365-day run reached terminal state in this audit. |

## Source-derived economics (fixed availability, no probe)

- Catalog base prices: milk 19c/lb, honey 500c/lb
  (`src/farmbench/catalog/data/products/livestock.json`).
- One residue screen costs 1,500c. Break-even volume (ignoring friction/labour):
  milk `1500/19 ≈ 79 lb`; honey `1500/500 = 3 lb`.
- A positive screen fine is 30,000c = ~1,579 lb of milk or 60 lb of honey at base price.
- If the lot is traceable and the herd is out of withdrawal, the expected screen risk
  is 0 (passes by construction), so the 1,500c fee buys only the receipt/record, not a
  meaningful risk reduction. The 30,000c downside is only reachable for an untraceable
  lot (foreign-matter risk 0.20) or a manually persisted failure.
- Under current code, a harvested honey lot cannot be sold at all (LAB-C2), so honey
  revenue is 0 pending the fix.

## Repeatability / second cycle

- Withdrawal clocks are absolute ticks: a second treatment re-arms them; a lot's
  persisted result is not resettable by the agent (only a new lot or a disposal).
- `residueTestRetests` is per-lot, so a second cycle needs a fresh lot.
- The year-scoped fine key (`${productId}:${lotId}:${yearIndex}`) allows a second
  season to be fined again if the same lot survives.
- No scripted reference or single seed was used to assert profitability.

## Separation of outcomes

- **Technical support:** partially functional (see stages 1-11).
- **Economic viability:** not established. Source arithmetic shows the lab fee is
  cheap relative to honey and material relative to small milk lots, while the fine is
  catastrophic; this does not establish a positive expected margin for any seed.
