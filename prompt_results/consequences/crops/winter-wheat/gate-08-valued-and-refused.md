# Gate 8 — Valued and refused correctly

**Verdict: Partial.** Grain is valued from persisted lot truth at every outlet and cannot be upgraded by a caller label. Straw is valued and saleable, but through a generic bulk-lot tool, and the straw byproduct is credited twice from the same residue through two different authorities. Winter wheat's whole-field lot misses the DON evidence the zoned lot carries.

## Trace tuple

| Item | Evidence |
|---|---|
| Public tool/action and schema | `sell_spot`, `sell_direct`, `sell_product`, `sell_bulk_lot`, `haul_load`/`settle_elevator`, `donate` (community), `manage_storage`. |
| Registration and availability predicate | Phase `M/A/E`; `sell_product` herd-gated (straw-bedding is not a livestock product); `sell_bulk_lot` always available. |
| Handler | `markets-tool-sell-spot.ts`, `market-channels.ts`, `markets.ts` (`sell_product`), `manure.ts#sellBulkLot`, `logistics.ts` (elevator). |
| Engine mutation | Inventory decrement, cash/ledger posting, `incomePostedStamp` (straw helper only), buyer standing. |
| Scheduler/Night caller | Limit orders and contract settlement at Night (`market-system.ts`). |
| Persisted state | Lot `grade`, `moisturePct`, `testWeight`, `sproutDamagePct`, `donRiskPct`, `storageQuality`, `valueCents`; `incomePostedStamp`. |
| Observation/alert | `preSaleStorageRiskView`, storage status, field-status lot quality. |
| Recovery action | Dry/aerate; dispose refused lots. |
| Buyer/disposal gate | `settledLotPriceCents` → `cropQualityRefusal`/`effectiveGradeForLot`; `assertLotSaleable`; `storagePestBuyerGate`; `lienSaleGuard`; `foodBank`/donation outlet. |
| Ledger/NAV settlement | Sale posts `cash`/`crop_sales`; straw posts `other_income`; bedding consumption posts an expense; NAV drops the sold lot. |
| Exact source symbols | `settledLotPriceCents`, `buildSettlementTicket`, `effectiveGradeForLot`, `cropQualityRefusal`, `assertLotSaleable`, `sellSpotLot`, `sellBulkLot`, `strawIncomeOnceKey`, `strawIncomeAlreadyPosted`, `harvestToInventory`. |
| Evidence class | source-verified. |

## Grain truth

- Spot settlement reads the lot's persisted grade through `effectiveGradeForLot` (`markets.ts:865`), which caps at `sample` for a persisted refusal, applies the crop refusal matrix, bruise/chilling ceilings and the mycotoxin index, and then `settledLotPriceCents` applies the canonical grade haircut and refuses/zeroes where the matrix says so (`market-sale-paths.ts:476-704`). A caller grade or price cannot upgrade it; price-like caller arguments are rejected as ignored (`markets-tool-sell-spot.ts:249-259`).
- Winter wheat's severe moisture gate is the catalog `16%` (`grain-handling.json`), so a normal 18–23% harvest is refused at the elevator until dried (`assertLotSaleable`, `elevator.ts:446-504`). That is a correct refusal with an enabling tool (`manage_storage`, `dry_batch`).
- `sample` grade settles at the engine quote; a zero quote stays zero.
- **Gap (F6):** the whole-field harvest stamps `donRiskPct` only for barley (`crop-completion-harvest.ts:1121-1164`, write at `1438`), while the zoned harvest stamps it for winter wheat whenever disease pressure > 0 (`crop-zone-commit.ts:473-499`). `cropQualityRefusal` has no winter-wheat branch at all (`crop-quality.ts:2309-2405`). The same wheat harvested through two paths therefore carries different DON evidence into storage and sale.

## Straw truth

- At harvest, `straw_yielding` mints `L-<order>-STRAW` (whole-field, `crop-completion-harvest.ts:574-585`) or `L-<order>-STRAW-<zone>` (zoned, `crop-zone-commit.ts:1191-1202`) at `12 ¢/kg`, and 85% of the residue is removed from the field so a later `bale_straw` only recovers what is left (`crop-completion-harvest.ts:1626-1634`).
- The lot is real: NAV sums every lot's `valueCents` (`scoring.ts:771-779`), livestock bedding consumes straw and posts the value as bedding expense (`livestock.ts:487-518`), and `sell_bulk_lot` accepts it because its gate only rejects a kg-unit product when the category is not `feed` **and** the unit is not kg (`manure.ts:102-114, 129-155`). At 12 ¢/kg the sale price equals the minted value.
- **No dedicated sale path / dead once-key (L2):** `strawIncomeOnceKey` and `strawIncomeAlreadyPosted` have no callers outside their own module (`market-sale-paths.ts:249-257`); `sell_bulk_lot`'s description says “feed or manure” even though it sells bedding. The lot's `incomePostedStamp` is never set.
- **Two authorities (F9):** harvest mints straw for free from 85% of residue, then `bale_straw` can mint another 85% of the remaining 15% (the residual is above `MIN_BALE_RESIDUE_KG_HA = 300` at full yield), charging machine/fuel/labour for the second pass. No mass is counted twice, but the same byproduct is credited through two paths with very different costs.

## Anti-laundering checks

| Attempt | Result |
|---|---|
| Relabel a DON/sprout lot at sale | Refused/overridden: lot-carried quality wins over caller labels (`market-sale-paths.ts:479-551`). |
| Split the lot to get a clean grade | Grade travels on each lot's own persisted fields; a split copies the same storageQuality/grade (`storage-logistics.ts#consumeInventoryQuantity` pro-rates value). No clean copy is minted. |
| Donate a refused lot | Food-bank outlet applies the shared safety gate and is NAV-neutral (`community-welfare.md` §Food-bank donation outlet). No cash or NAV credit. |
| Second sale of the same straw | `sell_bulk_lot` decrements the lot quantity; a repeat overdraw is `VALIDATION_ERROR`. No double cash. |
| Phantom straw from a failed stand | Harvest refuses a failed stand (`CROP_FAILED`, `registry-work-order-harvest.ts:268-277`); termination mints no straw. None found. |
| Phantom grain from an unharvested stand | No harvest completion → no lot. None found. |

## Verdict

Grain refusal and valuation are correctly single-authoritative; the DON stamp is not. Straw is valued, consumable and saleable, but not through its own authority.
