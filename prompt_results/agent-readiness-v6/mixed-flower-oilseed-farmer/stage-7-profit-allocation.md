# Stage 7 — Profit allocation

**Verdict: partially functional.** Costs and revenues settle per enterprise through the shared ledger, but there is no per-enterprise allocation readout and flower NAV is not separated.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Cost reconciliation | pass | seed, labour, grading/cooling, rotation quality and fuel post once | source-verified |
| Bunch revenue | pass | `flowerEnterpriseBudget` (`flower-enterprise.ts:793`) aggregates flower revenue and cost stack with provenance | source-verified |
| Oilseed revenue | pass | `settledLotPriceCents`, IP settlement, elevator tickets | source-verified |
| Separate contribution readout | fail | no oilseed enterprise report and no combined allocation view (MX-2) | source-verified |
| NAV | partial | shared buckets, no flower line (MX-1) | source-verified |
| Receivables | pass | scheduled collections settle in the evening (`settleDueCollections`, `marketing-contracts.ts:323`) | source-verified |

## Trace

- Engine: `flowerEnterpriseBudget` (793), `flowerEnterpriseObservation` (927), `settledLotPriceCents` (`market-sale-paths.ts`), `settleDueCollections` (`marketing-contracts.ts:323`), `postLedgerEntry`, `detailedNavSync` (`state/nav.ts`).
- Persisted state: ledger, inventory, receivables, contracts.

## Notes

An agent can reconstruct contribution from ledger memos, but no tool publishes it; the flower budget covers only flower crops. This is a reporting gap, not a settlement defect.
