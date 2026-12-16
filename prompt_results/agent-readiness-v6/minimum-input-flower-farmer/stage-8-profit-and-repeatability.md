# Stage 8 — Profit and repeatability

**Verdict: partially functional (technical); economic viability not established.**

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Cost reconciliation | pass | seed, hand labour, spoilage and cull disposal all post to the ledger; revenue settles once | source-verified |
| Saved input spend | pass | skipping spray/fert saves cash but lowers grade through quality factors | source-verified |
| Lower grade/price | pass | grade discounts and channel mix are priced | source-verified |
| Second low-input cycle | partial | a second plant/cut cycle is possible only after buying a cooler (MI-1) | source-verified |
| Guard paths | pass | refusals are non-destructive | source-verified |
| NAV | partial | flower value in shared buckets; no flower NAV line | source-verified |
| 365-day terminal state | not probed | no authorized run | not re-probed |
| Economic viability | not established | no fixed-seed comparison against a high-input baseline | not verifiable |

## Trace

- Cash/NAV: seed, labour, cooling capital, disposal, bunch revenue; `scoreFarmRun`, `detailedNavSync`.
- Invariants: `assertStateInvariants`, `assertHistoryAndGradedLots`.
- Symbols: `flowerEnterpriseBudget` (`flower-enterprise.ts:793`), `flowerEnterpriseObservation` (927).

## Notes

The min/max strategy is technically coherent except at the cooler gate: the only way to complete a flower harvest is to buy a 400,000c cooler, which dominates the saved input spend. That makes the low-input persona economically dominated without a run. No seed establishes profitability.
