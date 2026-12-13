# Stage 6 - Production and sale

Question: can the solo farm follow a public path to a sellable lot, delivery or direct sale, cash/receivable, inventory reduction and NAV, with every sale gate and a recovery path?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Harvest → lot | engine | `harvestToInventory`, `applyCropWorkOrderCompletion` | `src/farmbench/engine/crop-completion-harvest.ts`; `harvest.ts` |
| Bin capacity | harvest | `BIN_FULL` queues order | `crop-completion-harvest.ts:449-500` |
| Spot sale | `sell_spot` | price from engine quote, lot settled | `src/farmbench/tools/registry/markets-tool-sell-spot.ts:752-776` |
| Lien gate | sale | `lienSaleGuard` | `src/farmbench/engine/lender.ts:846-873` |
| Livestock product | `sell_product` | `sellLivestockProduct` | `src/farmbench/tools/livestock/registry-livestock-sales.ts:477-1360` |
| Shared livestock gate | sale | `livestockSaleGate` | `src/farmbench/engine/livestock-sale-gate.ts:476` |
| Ledger posting | settlement | `postLedgerEntry` | `src/farmbench/engine/ledger.ts:147` |
| Invariants | tick | `assertStateInvariants` | `src/farmbench/engine/state/invariants.ts` |
| Scoring | run | `scoreFarmRun` | `src/farmbench/engine/scoring.ts:13` |

## What works

- A solo farmer can plant, activate with the owner as operator, harvest into integer lots (with bin-full rollback), then sell through the spot/elevator/direct/contract outlets; each settlement decrements the priced lot and posts once.
- Every livestock outlet shares the sale gate, and the spot path rejects caller pricing.
- Invariants and NAV run on the resulting state, so a sale is durable across the next tick.

## What is broken or missing

- **The spot sale can guard a different lot than it settles** when no lotId is passed (F-CRO-01/F-71-02), which matters for a solo farm that typically sells by crop rather than by lot id.
- **Livestock product sale has no lien gate** (F-71-03).
- **The solo path's exact sweep was not traced end-to-end** (harvest → store → dry → sell → NAV) without a dispatcher probe.

## Verdict for this stage

Partially functional: the solo sale loop is supported and posts once, with the guard-lot defect shared with the crops audit.

## Fixes

1. Resolve the settlement lot once and guard it (F-CRO-01).
2. Add the lien gate to product sales (F-71-03).

## Regression scenarios

- Positive: a solo harvest and spot sale posts cash once and reduces the lot.
- Negative: a pledged lot is refused; a caller price is rejected; a full bin queues the harvest with the stand intact.
