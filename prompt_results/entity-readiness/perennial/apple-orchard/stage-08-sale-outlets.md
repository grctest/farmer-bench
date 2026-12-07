# Stage: Sale and outlet gates

Verdict: **Partially functional**

Book-value fruit sale is caller-proof, but the donation outlet omits the lien gate.

| Claim | Source symbol | Gate | Evidence |
|---|---|---|---|
| price from round(lot.valueCents/quantity), revenue = lot.valueCents | `#sellPerennialFruitLot` (1062-1073) | Effective | source-verified |
| no external quote and no caller price | 1066-1070; tool only reads lotId (`registry/perennial-blocks.ts` 384-391) | Effective | source-verified |
| lien guard | 1058-1061; `lender.ts#lienSaleGuard` (815-824) | Executed | source-verified |
| refused grade | 1055-1057; `#FRUIT_REFUSED_GRADES` (267) | Executed | source-verified |
| paid disposal | `#disposePerennialFruitLot` (1133-1190) | Executed | source-verified |
| donation disposes refused grade | `registry/community.ts#disposeRefusedLotForDonation` (224-250) | Effective | source-verified |
| donation does NOT apply the lien guard | `registry/community.ts` (1400-1450) | Effective | GAP (M-04) |

Trace: `sell_perennial_fruit` (order 150.55) resolves the lot from inventory, refuses a flower-bunch lot, a missing/non-perennial lot, a relabelled sale basis, a refused grade and a pledged lot without release, then posts cash/crop_sales and consumes the lot. The caller supplies only a lot id; the sale price is the persisted book value, so there is no money-mint via a caller price. Donation applies the quality gate (a refused fruit lot is routed to paid disposal) and the generic safety block, but never calls `lienSaleGuard`, so a pledged fruit lot can be donated while its sale is refused (finding M-04). For apple no lot exists in-horizon, so this is source-only.
