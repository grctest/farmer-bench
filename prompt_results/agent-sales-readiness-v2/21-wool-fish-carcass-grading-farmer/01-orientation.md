# 01 — Orientation

Does `buildObservation` expose wool, fish and carcass lots with grade and dressing yield before sale?

## What the design docs promise

- `lat.md/livestock-systems.md` says wool is graded by `woolGradeForHerd` before sale, fish retain the grade stamped at harvest, and `get_herd_status` surfaces herd state without hidden truth.
- `lat.md/enterprise-economics.md#Chains and sale paths` says every sale path resolves a lot's grade-adjusted value so grade premiums reach cash.
- `lat.md/catalog-domains.md` says catalogs are the data contract for every price.

## Source trace

| Surface | File / symbol | What is exposed |
|---|---|---|
| Top-level observation | [`observe.ts#buildObservation`](/workspace/farmer-bench/src/farmbench/engine/observe.ts) | `herds`, `sales`, `ponds`, `alerts`, `notices` |
| Wool size/grade/value | [`observe-alerts.ts:5293`](/workspace/farmer-bench/src/farmbench/engine/observe-alerts.ts:5293) | sheep herd `wool.{grade,clipLb,priceCentsPerLb,clipValueCents,clipTakenThisYear}` |
| Fish grade | [`observe.ts:6304`](/workspace/farmer-bench/src/farmbench/engine/observe.ts:6304) | `ponds[].grade` (from `fishGrade`) + `gradeBasis`/`gradeSettlementInput` |
| Fish grade alert | [`observe-alerts.ts:2246`](/workspace/farmer-bench/src/farmbench/engine/observe-alerts.ts:2246) | pond grade message + grade multiplier |
| Saleable lots | [`observe-views.ts:1596`](/workspace/farmer-bench/src/farmbench/engine/observe-views.ts:1596) | every inventory lot (`lot.quantity > 0`), sorted by id, capped at `SALES_SLICE_LIMIT = 4` |
| Lot quote | [`observe-views.ts:1636`](/workspace/farmer-bench/src/farmbench/engine/observe-views.ts:1636) | `basePriceCentsPerUnit = market?.pricesCents[lot.productId] ?? 0` |
| Carcass dressing | [`livestock-processing.ts#MEAT_DRESSING_SHARE`](/workspace/farmer-bench/src/farmbench/engine/livestock-processing.ts:50) | **not exposed** in observation or any read tool |

## Seed-1 probe results (`runtime-probed`)

- **Wool, after `buy_livestock sheep` + `shear_wool`:** the herd carries `wool: {grade:"A", clipLb:400, priceCentsPerLb:113, clipValueCents:45200, clipTakenThisYear:true}`, while the minted inventory lot is `{grade:"B", quantity:400, valueCents:40680}`. The observation readout reports the **next** clip's grade/value, not the lot actually produced.
- **Saleable-lots quote:** with only a wool lot in inventory, the `sales.saleableLots` row is `{cropId:"wool", grade:"B", basePriceCentsPerUnit:0, netQuoteCentsPerUnit:1, enablingTool:"sell_spot"}`. The real sale pays 102c/lb for grade B. The quote and enabling tool are both wrong.
- **4-lot cap:** the starting inventory has 4 lots (`diesel`, `layer-ration`, `straw-bedding`, `spare-parts`). Because `saleableLots` sorts by id and takes the first 4, a freshly sheared `WOOL-0-H-002` lot does **not** appear at all until an earlier lot is emptied.
- **Budget pruning:** with 5 inventory lots the entire `sales` slice was `undefined` (the 900-char `SALES_SLICE_CHAR_BUDGET` was reached; `SALES_SLICE_PRUNE_ORDER` drops `saleableLots` and `credentials`).
- **Fish:** with an aquaculture state injected, observation `ponds[0]` exposes `grade:"C"`, `gradeBasis:"persisted-state"`, `gradeSettlementInput:true`, and an alert `pond:...:grade:C ... 0.85x`. The public `get_fish_pond_status` tool does **not** include `grade` (only `healthPct`).
- **Carcass:** herd `avgWeightKg` is exposed when a weigh session has run, but there is no dressing-share, carcass-weight or pre-sale carcass-grade readout. `MEAT_DRESSING_SHARE` is only reachable by calling `process_livestock` / `send_to_processing`.

## Verdict

**Partially exposed.** Wool and fish grades are visible before sale (fish grade only in observation, not in the pond status tool), but the shared `saleableLots` projection is effectively broken for animal products: 0/1c quotes, wrong `enablingTool`, hard 4-lot cap, and a sales slice that can be pruned away. Dressing yield is not exposed at all.

Evidence class: `source-verified` + `runtime-probed` (fixed seed `1`).
