# Findings and fixes

All findings are **source-verified** against current
`/workspace/farmer-bench/src/farmbench` (2026-12-13). No runtime probe was
authorized.

## FL-01 (Medium) - flower economics are provisional

- **Evidence.** Both flower ids carry `estimate`/`low` provenance for yield, price and channel capacity (`lat.md/flowers.md#Catalog identity and units`; `catalog/data/markets/markets.json:101-130`).
- **Impact.** The enterprise is mechanically complete but economic viability cannot be trusted until calibrated.
- **Fix.** Calibrate `cut_flowers`/`sunflower_flowers` bunch yield, base price and `florist_direct`/`flower_cull` capacity against buyer quotes in the catalog JSON and mark confidence accordingly.
- **Positive regression.** A budgeted season using the calibrated values lands inside the published profitability band.
- **Negative regression.** Oilseed `sunflower` (lb) economics are unchanged.

## FL-02 (Medium) - cooler is a mandatory fixed cost at the first cut

- **Evidence.** Harvest pauses with `COOLING_REQUIRED` and the stand intact without a serviceable cooler (`crop-completion.ts:1440-1478`; `infrastructure-assets.ts#flowerCoolingGate`); the cooler charges 900 c/day base plus handling (`infrastructure-assets.ts:387, 667, 701`).
- **Impact.** The first cut cannot settle until capital and energy are spent; an agent that did not budget it stalls.
- **Fix.** Surface the cooler prerequisite and its capital/energy band in `get_crop_guide`/`get_profit_levers` for flower crops.
- **Positive regression.** The guide names the cooler and its cost before planting.
- **Negative regression.** Non-flower crop guides are unchanged.

## FL-03 (Low) - no separate flower NAV line (prior FF-05)

- **Evidence.** Flower lots are inventory and stands are growing crops; `computeDetailedNav` prices the shared buckets (`scoring.ts#computeDetailedNav`; `crop-valuation.ts#growingCropValueCents`).
- **Impact.** Presentation only; the asset is valued.
- **Fix.** If a dedicated line is wanted, add a signed sub-bucket fed by the existing lot/stand valuation; otherwise document the omission.

## FL-04 (Medium) - florist sales move the elevator counterparty's standing

- **Evidence.** `florist_direct` and `flower_cull` both name `buyer_contact_id: "elevator-staff"` (`markets.json:111, 127`); the named elevator-staff contact folds into `COUNTERPARTY.elevator` (`lat.md/scoring.md#Settlement trust boundaries`; `engine/buyer-standing.ts#buyerStandingKey`).
- **Impact.** A florist channel's price is governed by grain-elevator standing, and cull sales share it with premium sales.
- **Fix.** Add a florist buyer contact and counterparty key in `markets.json` and `engine/reputation.ts#COUNTERPARTY`, and give `flower_cull` its own key.
- **Positive regression.** Florist standing changes after a florist miss while elevator standing does not.
- **Negative regression.** Grain elevator sales still price from elevator standing.

## FL-05 (Low) - grading throughput is far below channel capacity

- **Evidence.** `flower_grading` processes 300 kg/day (`postharvest.ts:90-100`) ≈ 826 cut-flower bunches at 0.8 lb/bunch, while `florist_direct` buys 2,400 bunches/day (`markets.json:107`).
- **Impact.** The grading bench is the bottleneck; extra harvest spoils while waiting.
- **Fix (or document).** Publish the effective bunch/day rate in the line description so an agent can size harvest to grading capacity.

## FL-06 (Low) - a flower lot can be routed through a non-flower line

- **Evidence.** Only `flower_grading` checks `flowerLot` (`postharvest.ts:482-485`); other lines accept a bunch lot and stamp a generic grade such as `A` (`postharvest.ts:577-585`), which no flower outlet accepts.
- **Impact.** A wasted pass and a lot that cannot be sold.
- **Fix.** Refuse non-ornamental lines for flower lots in `processHarvestLot`.
- **Positive regression.** `wash_pack` on a bunch lot returns `NON_ORNAMENTAL_LOT`.
- **Negative regression.** `flower_grading` still preserves the florist grade.

## Re-audit guard status

- **AUD-01:** resolved on the source side (flower enterprise implemented end to end); not re-reported.
- **AUD-02:** first half resolved - `floweringHeatGroup` has a flower branch and `FLOWERING_HEAT_RULES` has both flower entries (`crop-zones.ts:1790-1792`; `timing-curves.ts:682-695`). The second half ("no separate flower NAV line") is FL-03.
- **FF-03/FF-04/HI-04:** confirmed present (cull outlet, cooler gate, flower transplant entries).
