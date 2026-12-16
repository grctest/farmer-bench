# Gate 4 - Propagating

**Verdict: PASS**

- Evidence class: source-verified.
- A refusal reaches sibling lots, the herd, other buyers, processor capacity, elevator tickets, collateral and NAV through actual callers: `InventoryLotState` is shared by splits; `src/farmbench/engine/food-safety.ts#sharedOutletLotBlock` is called by donation, neighbour sale, insurance, dairy and water drought outlets; `src/farmbench/engine/lender.ts#lienSaleStatusForLot` is the one lien-aware sale query consumed by spot, elevator, direct, livestock-product, donation and forced-sale paths (committed-artifact, `lat.md/finance.md`).
- Standing moves through recorded outcomes: `src/farmbench/engine/buyer-standing.ts#recordBuyerSale`; market penalties `src/farmbench/engine/market-system.ts#DELIVERY_MISS_PENALTY_CENTS_PER_BU`.
- Rejection code path stays a domain refusal: `src/farmbench/tools/tool-codes.ts#DOMAIN_REJECTION_CODES`, `#canonicalToolCode`.
- The one unreachable propagation is the buyer-default marker (F-07-01).
