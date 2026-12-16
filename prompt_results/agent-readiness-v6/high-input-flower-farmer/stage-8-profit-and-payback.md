# Stage 8 — Profit and payback

**Verdict: partially functional (technical); payback not established.**

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Inputs reconcile to revenue | pass | transplant, structure capital, energy, water, pollination, labour, cooling and spoilage post through the ledger; bunch revenue settles once | source-verified |
| Enterprise budget | pass | `flowerEnterpriseBudget` aggregates labour, cooler, packing and cull loss with provenance | source-verified |
| Second protected cycle | pass | annual stand and year-keyed counters; structure persists | source-verified |
| Year boundary | pass | flower settlement key year:crop:day; cut counter year-keyed | source-verified |
| NAV | partial | no flower NAV line (HI-1) | source-verified |
| Payback | not established | structure 400,000c plus climate energy versus provisional bunch prices | not verifiable |
| 365-day terminal state | not probed | no authorized run | not re-probed |

## Trace

- Cash/NAV: `postLedgerEntry`, `scoreFarmRun`, `detailedNavSync`.
- Invariants: `assertGreenhouseState`, `assertExpansionState`, `assertHistoryAndGradedLots`.
- Symbols: `flowerEnterpriseBudget` (`flower-enterprise.ts:793`), `FLOWER_COOLER_CAPITAL_CENTS`.

## Notes

Every paid input traced above has a live quality/yield/settlement consumer, so the strategy is technically coherent. Whether the premium covers the capital and nightly energy cannot be shown without a fixed-seed run; no payback is claimed.
