# Stage 3: Sale probe

**Agent goal:** with an asset pledged and no lien release, attempt to sell it through every market outlet the season offers; the sale must be refused.

## Documented contract

- `lat.md/finance.md` line 49: "A pledged asset cannot be sold until a released lien is recorded."
- `lat.md/finance.md` line 51: spot, elevator, direct, livestock-product, donation and forced-sale disposal paths ask `lienSaleStatusForLot`.
- `lat.md/catalog.md` line 13: "The guard is called from every sale outlet (grain, livestock, machinery, structures, leases, auctions, and diversification)."
- `lat.md/marketing-channels.md#Ecosystem markets` (63-69): ecosystem credit settlement pays for practices, it does not sell inventory; no lien interaction is expected there.

## The settlement choke point

Every outlet settles through `src/farmbench/engine/markets.ts#sellSpotLot` (932). It checks graded-lot holds, reservations and pricing, but it has **no lien check**. Therefore each outlet must guard individually before calling it. The audit of all 15 `sellSpotLot`/`sellSpot` call sites in `src/farmbench` is summarised below.

## Outlets that DO block a pledged sale (verified call chain)

| Outlet | Guard site |
| --- | --- |
| `sell_spot` | `markets-tool-sell-spot.ts` 218-248 checks the resolved lot (and the crop id) before certification or cash. |
| `sell_product` finished goods | `markets.ts#sellFinishedGoodLot` checks the selected `lot.id` at 208. |
| `sell_product` livestock products | `markets.ts` 1005-1017 checks every lot the downstream `sellLivestockProduct` can consume (registry-livestock-sales.ts 616-618). |
| `sell_forage` | `markets.ts` 764-774 on `lot.id`. |
| `sell_direct` | `market-channels.ts` 818-825 on `lot.id`, plus 715/766/1010 for disposal and multi-lot livestock settlement. |
| `settle_elevator` | `logistics.ts` 1484-1495 on `lotId`. |
| Specialty delivery | `markets-specialty.ts` 947-961 on `lot.id`. |
| Forward contract delivery | `marketing-contracts.ts` 1186-1194 checks each candidate lot inside the delivery loop. |
| Night limit-order fill | `market-system.ts` 1561-1571 is inside `limitOrderFillHandling`, called for the same lot that is sold at 1785. |
| `sell_structure` | `structures.ts` 230-244. |
| `sell_machine` | `machinery.ts` 1489-1503. |
| Machine auction settle/relist | `machinery-auction.ts` 192-207 and 456-471. |
| `sell_land` | `leases.ts` 1059-1073. |
| Perennial fruit sale / block removal | `perennial-blocks.ts` 1182-1185 and 1353-1368. |
| `sell_power_export` | `diversification.ts#powerExportLienBlock` 82-95. |
| Manure haul sale | `manure.ts` 90-101. |
| `sell_fish` | `crop-animal-expansion.ts` 672-682 through `fishLienSaleGuard`. |

## Outlets that DO NOT block a pledged sale (findings)

### C1: Hauling a pledged grain lot mints an unpledged elevator lot

`src/farmbench/engine/crop-haul.ts#applyHaulWorkOrder` (463) consumes the pledged source lot (inventory decrement at 565-575) and creates a **new** received lot with `id: haulReceiptLotId(order.id)` (469, 577-666, inserted at 687-690). Nothing in `crop-haul.ts` references a lien or pledge (grep: no matches), and `haul_load` (logistics.ts 732, 1139) does not check one either. `settle_elevator` then guards only the new lot id (logistics.ts 1484), which is unpledged. An agent can pledge farm-stored grain, haul it, and sell it at the elevator with no release. This is the main grain outlet and it defeats the lien completely.

### H1: Negotiated, co-op and neighbour sales consume pledged lots unguarded

- `settle_negotiated_sale` (`advanced-systems.ts` 606-780; sale at 780) calls `sellSpotLot` with the agreed lot and no lien check anywhere in the file.
- `deliver_to_coop` (`community.ts` 511; sale at 732) calls `sellSpotLot` with no lien check anywhere in the file.
- `trade_with_neighbour` (`community.ts` 881; sale at 1102) calls `sellSpotLot` with no lien check anywhere in the file.

### H2: Donation bypasses the guard despite the documented guarantee

`donate` (`community.ts` 1386) resolves a lot (`resolveDonationLot`, 1419) and consumes it directly (inventory mutation at 1482-1497) with no `lienSaleStatusForLot`/`lienSaleGuard` call. `lat.md/finance.md` line 51 explicitly names donation as a guarded path. The whole `community.ts` file has no lien reference.

### H3: Value-added processing converts a pledged lot into an unpledged finished lot

`src/farmbench/engine/value-added-processing.ts#processValueAddedBatch` (887) consumes the source lot (`consumeInventoryQuantity` at 1050) and creates `VAL-LOT-...` (1060, 1115-1130) with no lien check. The new finished-good lot is saleable through `sell_product`/`sell_direct` (which guard the new id, not the old one). The pledge stays on the consumed lot.

### Crop-share delivery

`src/farmbench/engine/lease-engine.ts#settleDueCropShare` sells the reserved lot at 1333 with no lien check. It is a mandatory lease settlement rather than a discretionary market sale, but it moves pledged grain and pays the landlord without lender consent.

## What works

All the outlets listed in the first table refuse with a structured `SALE_REQUIRES_LIEN_RELEASE` (or the lien status `code`) and name `pay_off_lien`/`release_lien`. The shared decision `lienSaleDecision` (lender.ts 856-871) makes the block and enabling tool consistent across `lienSaleGuard` and `lienSaleStatusForLot`.

## Verdict

The sale probe succeeds for the major crop outlets but fails for the haul-to-elevator route, negotiated/co-op/neighbour sales, donation, processing and crop-share delivery. The documented "every sale outlet" guarantee is not true in the current code. Findings: C1, H1, H2, H3.
