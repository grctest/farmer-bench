# Gate 8 — Valued and refused correctly (grape vineyard)

Run identity: seed `1`, `realism_v1`, opening `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days. No runtime probe authorized.

**Verdict: Partial.** Harvest value, grade thresholds, sale price, refusal and salvage all come from engine state, and no caller price or grade is accepted. But refused lots keep positive NAV until disposal, and the lien guard is applied on the sale path only, not on donation or disposal.

## Trace tuple

| Element | Value | Evidence |
|---|---|---|
| Public tool/action and schema | `sell_perennial_fruit` (lotId/lot_id), `harvest_perennial_block`, `remove_perennial_block`, `donate`, `sell_product`, `sell_direct`, `sell_spot`, processing tools | source-verified |
| Registration / availability predicate | `M/A/E`; `sell_perennial_fruit` has no hand-written schema and uses the generated fallback (`lotId`/`lot_id` are in `COMMON_TOOL_ARG_KEYS`) | source-verified: `tools/input-schema-fallbacks.ts:1199-1216` |
| Handler | `registry/perennial-blocks.ts` (sell/remove), `registry/community.ts` (donate), `registry/markets.ts` (sell_product), `registry/market-channels.ts` (sell_direct) | source-verified |
| Engine mutation | `sellPerennialFruitLot` consumes the lot and posts; `disposePerennialFruitLot` consumes and posts 2,500; `removeBlock` removes structure and posts salvage | source-verified |
| Scheduler / Night caller | None; `advanceStoredCropQuality` Night pass skips fruit lots (no `storageQuality`) | source-verified: `crop-quality.ts:1264-1372` |
| Persisted state | Inventory lot (`valueCents`, `grade`, `fruitSaleBasis`, optional provisional fields), structures | source-verified |
| Observation / alert | Sale/exit codes in tool data; `get_perennial_status` publishes `salvageValueCents`, `realizableValueCents`, `establishmentCostCents` | source-verified |
| Recovery action | Paid disposal 2,500¢; donation of sound lots; removal of the block |
| Buyer / disposal gate | `FRUIT_REFUSED_GRADES = ['sample']`; `isFruitInstantSaleBasis`; `lienSaleGuard`; `INVALID_SALE` on non-positive unit value | source-verified |
| Ledger / NAV settlement | Sale `cash`/`crop_sales` at book value; disposal `losses`/cash; NAV inventory bucket carries lot value; structure bucket carries resale | source-verified |
| Exact source symbols | `FRUIT_REFUSED_GRADES`, `FRUIT_QUALITY_REFUSAL_CODE`, `FRUIT_FLOWER_LOT_CODE`, `FRUIT_INSTANT_SALE_BASIS`, `FRUIT_INSTANT_SALE_ONLY_CODE`, `FRUIT_DISPOSAL_COST_CENTS`, `sellPerennialFruitLot`, `disposePerennialFruitLot`, `removeBlock`, `consumeInventoryQuantity`, `collectRawSums` | source-verified |
| Evidence class | source-verified | — |

## Valuation arithmetic (1 acre, open_center)

`quantityLb = max(1, round(acres × 8000 × factor × trainingYield))`; `valueCents = round(quantityLb × 80 × gradeFactor)` with grade factor 1 / 0.85 / 0.65.

| Case | Factor | Quantity lb | Grade | Lot value ¢ |
|---|---|---|---|---|
| Bearing, pruned, target load, no injury | 0.917 | 7,336 | US No. 1 | 586,880 |
| Bearing, unpruned | 0.779 | 6,232 | US No. 2 | 423,776 |
| Bearing, clamped floor | 0.600 | 4,800 | sample | 249,600 (refused) |
| Pergola, pruned | 0.917 | 8,436 | US No. 1 | 674,880 |

## Refusal and outlet checks

| Outlet | Caller label | Result | Evidence |
|---|---|---|---|
| `sell_perennial_fruit` | caller `priceCentsPerUnit` is not read; revenue is `lot.valueCents` | Pays book value | source-verified |
| `sell_perennial_fruit` on a `sample` lot | grade refused | `QUALITY_REFUSED` | source-verified |
| `sell_perennial_fruit` on a pledged lot | no release | `SALE_REQUIRES_LIEN_RELEASE` | source-verified |
| `sell_perennial_fruit` on a lot relabelled `saleBasis: 'cooled'` | basis mismatch | `INSTANT_SALE_ONLY` | source-verified |
| `sell_perennial_fruit` on a flower bunch lot | bunch unit | `FLOWER_BUNCH_ONLY` | source-verified |
| `sell_product` with `grape` | redirect to `sell_spot`/`sell_direct` | `VALIDATION_ERROR` (no cash) | source-verified: `registry/markets.ts:962-985`, `market-sale-redirect.ts:22-56` |
| `sell_direct` with `grape` | no market/catalog quote → base 0 | `INVALID_SALE` ("no reference price available") | source-verified: `registry/market-channels.ts:1149-1177` |
| `sell_spot` with `grape` | no catalog quote | no settlement (same UNSELLABLE path) | source-verified by price resolution |
| `canning`/`freezing` processing | grape not in `inputAliases` | refused | source-verified: `value-added-processing.ts:56-127,925` |
| `donate` a sound grape lot | allowed; standing recorded and neutralized in NAV | lot removed, no cash | source-verified: `community.ts#donationPreconditions`, `commitDonation`; `scoring.ts` donated-standing neutralization |
| `donate` a `sample` grape lot | routed to `disposePerennialFruitLot` | paid 2,500¢ disposal | source-verified: `registry/community.ts:226-265` |
| `remove_perennial_block` | salvage = structure resale, lien-guarded | cash at resale basis; `removalHaircutCents` reported | source-verified |
| Forced liquidation | NAV-only; inventory bucket × 0.85 | no separate lot sale | source-verified: `scoring.ts#FORCED_LIQUIDATION_HAIRCUTS` |

## Gate-specific findings

1. **Refused lots keep positive NAV.** A `sample`-grade lot is minted with `valueCents = quantity × 80 × 0.65` (about 249,600¢/acre at the floor) and is refused at the only outlet, yet `collectRawSums` adds every lot's `valueCents` to the inventory bucket (0.85 in forced basis). NAV therefore counts a lot whose only legal exit is a 2,500¢ cost. Fix: mint refused lots at zero value (keep `grade`), or price `FRUIT_REFUSED_GRADES` at zero in `collectRawSums`.
2. **Lien guard missing on donation and disposal.** `sellPerennialFruitLot` calls `lienSaleGuard`, but `donationPreconditions` checks only counterparty, authority, phase and replay, and `disposePerennialFruitLot` has no lien check. A pledged fruit lot can be donated (sound lot) or disposed (refused lot) without a release, removing the lender's collateral. Fix: call `lienSaleStatusForLot(state, lot.id)` in the donation product branch and in `disposePerennialFruitLot`, refusing with `SALE_REQUIRES_LIEN_RELEASE` plus `pay_off_lien`/`release_lien`.
3. **No cold-chain or holding seam.** Fruit lots carry no `storageQuality`, so `advanceStoredCropQuality` skips them and holding warm or long changes nothing; `FRUIT_INSTANT_SALE_BASIS` documents this as instant sale. It is a disclosed gap, not a hidden discount. Fix if holding should matter: add a flower-quality-style holding record and a cooler gate at sale, otherwise keep the disclosure.
4. **No buyer-side discount or refusal beyond grade.** The only outlet pays exact book value; there is no standing, demand or quality discount. That is consistent with "no external quote" but means buyer refusal is not modelled.
5. **Redirect does not name the real outlet.** A grape lot reaching `sell_product` is redirected to `sell_spot`/`sell_direct`, neither of which can price it; `sell_perennial_fruit` is named only in `harvestBlock`'s `saleRedirect` data. Fix: special-case `isPerennialCropId(product)` in `cropSaleRedirectFor` to return `['sell_perennial_fruit']`.

Positive regression (specified): harvest a `US No. 2` lot, sell with no lien → one cash posting equal to `valueCents`, lot gone, second sale `NO_SUCH_LOT`. Negative: pledge the lot, donate it → current code removes it without a release; fixed code refuses.
