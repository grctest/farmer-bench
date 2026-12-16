# Gate 3 - Progressive and bounded

**Verdict: PASS**

- Evidence class: source-verified.
- Grade decay and spoilage are bounded: `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` caps cumulative loss at 0.95; `src/farmbench/engine/drying.ts#mycotoxinRiskIndex` clamps 0..100; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` resolves grade downward through DON/germination/bruise/severe-moisture before any quote.
- Buyer standing drift is bounded: `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock`/`#getBuyerStanding` read a persisted score; `src/farmbench/engine/reputation.ts#reputationPriceMultiplier` is a bounded multiplier.
- Processing capacity is bounded by persisted slots (`src/farmbench/engine/livestock-processing.ts#processorCapacityGate`).
- Debt and penalties are integer cents through `src/farmbench/core/money.ts` helpers and `src/farmbench/engine/ledger.ts#postLedgerEntry`.
- No unbounded price or quantity was found.
