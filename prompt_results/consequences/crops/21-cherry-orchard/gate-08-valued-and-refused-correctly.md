# Gate 8 — Valued and refused correctly

**Verdict: Partially functional.** Grade → lot value → book-value sale → cash → NAV is one truth,
with grade refusal, relabel rejection and lien guards at the main outlets. Two weaker outlets lack
the lien guard, and there is no cold-chain regrading seam for fruit lots.

| Trace field | Current source |
|---|---|
| Public tool / action | `harvest_perennial_block`, `sell_perennial_fruit`, donation, forced sale, value-added processing, `pay_off_lien`, `remove_perennial_block`. |
| Handler | Registry: `perennial-blocks.ts` lines 423–439 (sale), `community.ts#disposeRefusedLotForDonation` (line 226), `market-channels.ts#disposeRefusedLotForForcedSale` (line 209), `value-added-processing.ts#disposeRefusedLotForProcessing` (line 39). |
| Engine mutation | `harvestBlock`, `sellPerennialFruitLot`, `disposePerennialFruitLot`, `removeBlock`, `consumeInventoryQuantity`. |
| Scheduler / Night caller | None for sale; nightly storage decay (`crop-quality.ts#advanceStoredCropQuality`, line 1264) ignores fruit lots because they carry no `storageQuality`. |
| Persisted state | Lot `grade`, `valueCents`, `quantity`, `fruitSaleBasis`, `provisional*` fields; `programsState.applications` lien markers; structure `resaleValueCents`. |
| Observation | `perennialBlockView`, `get_perennial_status` values, `lienSaleStatusForLot` badge. |
| Recovery | Paid disposal for refused grades; lien release for pledged lots; removal for salvage. |
| Buyer / disposal gate | `FRUIT_REFUSED_GRADES = ['sample']`, `FRUIT_QUALITY_REFUSAL_CODE = 'QUALITY_REFUSED'`, `#isFruitInstantSaleBasis` → `INSTANT_SALE_ONLY`, `bushelOnlyLotBlock` → `FLOWER_BUNCH_ONLY`, `lienSaleGuard`, `lienSaleStatusForLot`, `#INVALID_SALE`. |
| Ledger / NAV | `cash`↔`crop_sales` at `lot.valueCents`; `losses`↔`cash` 2,500¢ at disposal; `cash`↔`equipment` at removal resale. |
| Evidence class | **source-verified**; no runtime probe. |

### Value chain (source-derived)

1. `perennialBlockFactor` → `grade` thresholds (0.85 / 0.70) and `gradeFactor` (1 / 0.85 / 0.65) in `harvestBlock` lines 1017–1027.
2. `unhaircutValueCents = round(quantityLb × 90 × gradeFactor)`; cherry is not the provisional crop, so `valueCents = unhaircutValueCents` (lines 1025–1063). No caller-supplied price is read at harvest or sale.
3. `sellPerennialFruitLot` checks, in order: `bushelOnlyLotBlock` (flower-lot refusal), perennial id and positive quantity (`NO_SUCH_LOT`), `isFruitInstantSaleBasis` (`INSTANT_SALE_ONLY` for a relabelled cooled lot), `FRUIT_REFUSED_GRADES` (`QUALITY_REFUSED`), `lienSaleGuard` (`SALE_REQUIRES_LIEN_RELEASE`), integer positive price and revenue (`INVALID_SALE`), then settles `revenueCents = lot.valueCents` (lines 1150–1210).
4. `removeBlock` settles the separate NAV structure at `structure.resaleValueCents` (worn), with its own lien guard and a same-year-harvest charge (lines 1353–1390).
5. NAV buckets: `computeNav` uses structures at par in the holding basis; `forcedLiquidationNav` applies `FORCED_LIQUIDATION_HAIRCUTS.perennial = 0.85` and `.structures = 0.5` (`scoring.ts#...`, lines 1054–1062).

### Outlet matrix

| Outlet | Refused `sample` lot | Pledged lot | Caller price/grade |
|---|---|---|---|
| `sell_perennial_fruit` | `QUALITY_REFUSED` | `SALE_REQUIRES_LIEN_RELEASE` | ignored; book value only |
| Forced sale (`market-channels.ts`) | paid 2,500¢ disposal via `disposeRefusedLotForForcedSale`, after `lienSaleStatusForLot` check | refused before disposal | ignored |
| Donation (`community.ts`) | paid 2,500¢ disposal via `disposeRefusedLotForDonation` | **no lien guard** — lot consumed | ignored |
| Value-added processing | paid 2,500¢ disposal via `disposeRefusedLotForProcessing` | **no lien guard** — lot consumed | ignored |
| `hold_produce` | `NON_PRODUCE_CROP` (cherry has no produce holding profile, `storage.ts#hold_produce` lines 3143–3150) | n/a | n/a |
| `remove_perennial_block` | n/a | `SALE_REQUIRES_LIEN_RELEASE` on structure | salvage at resale only |

### Gaps

- No cold-chain or holding-time degradation for fruit lots: `FRUIT_INSTANT_SALE_BASIS` stamps
  `holdingWindow:'none'`, `holdingTimeDiscountCents: 0` (lines 308–312) and `advanceStoredCropQuality`
  only reads lots with `storageQuality`. A warm 30-day hold cannot change a cherry lot's book value.
  `lat.md/crops.md` documents this as an intentional instant-sale basis (**committed-artifact**),
  but the prompt requires a poor-storage consequence, so it is reported as a gap (finding F-08).
- There is no independent buyer that can refuse or discount the same truth: the sole cash outlet is
  engine-owned and settles book value; buyer refusal is limited to grade/lien/basis codes.
- Donation and processing lien gaps (finding F-13).

### Positive / negative regression pair

- **Positive:** a `US No. 1` unpledged lot sells once for exactly `lot.valueCents` with one `cash`/`crop_sales` posting and lot removal; a `sample` lot is refused by `sell_perennial_fruit` and clears through one 2,500¢ disposal; a lot relabelled `saleBasis:'cooled'` is refused `INSTANT_SALE_ONLY`.
- **Negative:** a pledged lot presented at sale or forced sale returns `SALE_REQUIRES_LIEN_RELEASE` with no cash or inventory change; a second sale returns `NO_SUCH_LOT`; donation/processing do **not** currently refuse a pledged lot (known gap, not an expected pass).
