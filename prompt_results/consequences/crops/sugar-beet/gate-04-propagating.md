# Gate 4 — Propagating

## Scope

Frost/rot, high-tare lots, rejected grades and rotation pressure reaching clamp neighbours, feed buyers, the next crop and cash through real callers.

## Trace tuple

| Propagating source | Spread path (live callers) | Downstream state / cash | Bounds | Evidence |
|---|---|---|---|---|
| Clamp frost / wet / frozen decay | `advanceStoredCropQuality` writes `storageQuality.storageLossPct`, sugar/tare and `grade`; `sell_spot`/forward contract passes `storageQuality` into `settledLotPriceCents` → `rootStorageSettlementDock` → `payable` | Lower per-tonne price and grade; the same lot can also lose `quantity` from mass shrink; contract delivery shortfall if quantity falls below `contract.quantity` | `rootStorageSettlementDock` ≤ 0.6; `storageLossPct` ≤ 0.95 | `crop-quality.ts#advanceStoredCropQuality`; `market-sale-paths.ts#settledLotPriceCents` |
| High tare | `harvestQualityOverlay.quantityFactor = 1 − tare/100` reduces lot quantity at harvest; fare high raises `valueFactor` down and can push grade to `sample` | Lower lot mass and value; `sample` grade 15 % haircut at every outlet | Tare 4–20 % | `crop-quality.ts#sugarBeetQuality`, `#harvestQualityOverlay` |
| Rejected sample lot | `settledLotPriceCents` returns a refusal only for crops in `cropQualityRefusal`; **sugar beet has no branch**, so a degraded lot is priced (0.75–1.0 × base and 15 % `sample`) rather than refused | No feed/disposal spread today; any buyer sees the same discounted grade/value, **except** `process_harvest_lot` can regrade to `A` and drop the storage truth (F-01) | `GRADE_DISCOUNTS.sample = 0.15` | `crop-quality.ts#cropQualityRefusal`; `market-sale-paths.ts#settledLotPriceCents` |
| Rotation / pathogen pressure | Harvest writes a yielded `fieldHistory` row; next planting calls `rotationPathogenPressure(history, 'sugar_beet')` and `refinedRotationQualityFactor` (consecutive penalty, 0.96 root penalty if sugar beet in last two, 0.08 × pathogen pressure, 0.04 × weed pressure) | Lower `cumulativeQuality` → lower sugar / higher tare → lower value; `get_field_status` exposes `rotationPathogenPressure` | Factor clamped 0.72–1.05; interval 3 years | `crop-quality.ts#rotationPathogenPressure`, `#refinedRotationQualityFactor`; `field-history.ts#rotationAcceptance` |
| Unharvested stand | **Broken:** no history row, no marker, no next-year pressure (F-04). Only the failed `cropStand` persists and blocks a new plant until `terminate_crop`/replant | No rotation or plow consequence next year | n/a | `field-history.ts#UNHARVESTED_HISTORY_MARKERS`; `crop-completion.ts#advanceFieldCrop` |
| Plow obligation | Harvest sets `plowRequiredNext`; `plant_field` refuses a follower without a same-year `till` (`PLOW_REQUIRED`); `get_field_status` and the `crop:plow_obligation` alert name `start_work_order` | Blocks next-season planting and protects against the 0.85 `plowPenaltyFactor` if legacy direct callers plant anyway | Boolean, one clearing till | `crop-completion.ts:1022`; `registry-work-order-planting.ts:1526` |
| Donation / feed diversion | `donate` consumes a sugar-beet lot through `lotConsumptionBlock` + `neighbourSaleBlock` + `lotSettlementGuard`; no cash, standing gain, donation neutralises NAV | Lot exits; no price or value relabel accepted | Daily food-bank intake cap; no `sugar_beet` safety block exists | `community.ts#donate` |

## Neighbour / shared-facility propagation

- Sugar beet has no specialty programme (`SPECIALTY_PROGRAMME_TERMS` has no sugar-beet entry), so there is no identity-preservation contamination downgrade path for this crop.
- Root lots are not stored in grain bins; `store_root_crop` uses a root structure with per-lot `clampCondition`, so frost/rot is lot-local, not bin-mixed. There is no cross-lot clamp adjacency mechanism (no shared-clamp neighbour loss).
- Cash propagation is direct: lower quantity/value in the lot reduces sale cash; a forward contract shortfall books the published buyback/penalty if delivered quantity is below contract quantity.

## Verdict

Partial. Real propagation exists through grade/value factor to cash, through rotation history/plow obligation to the next season, and through storage decay/quality. Missing: a sugar-beet refusal path to feed/disposal, any clamp-neighbour spread (by design lot-local), and the entire unharvested carry to the next season (F-04). The post-harvest line is a laundering counter-path rather than propagation (F-01). Evidence: `source-verified`.
