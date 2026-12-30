# 01 — Orientation (pre-sale visibility of components, SCC tier, grade, cold chain)

**Question:** does `buildObservation` surface components, SCC tier, grade and cold-chain status before sale?

## Verdict

**Partial — components, SCC and cold chain are visible; the sale-ready grade/quote for a milk lot is not, and the milk lot is usually hidden by the 4-lot sale slice.**

## What works (source + probe)

- Herd detail (`src/farmbench/engine/observe.ts#HerdObservation`, built by `src/farmbench/engine/observe-views.ts#buildObservationTail`) publishes, for a dairy herd:
  - `milk: { fatPct, proteinPct }` from the persisted herd components (`observe-views.ts` dairy block, lines ~6475–6485);
  - `tankTempC`, `tankTargetC`, `tankSafeMaxC`, `tankFullDumpC`, `dumpShare`, `coolerWorking`, `coolerCapacityCPerTick`, `milkHold { active, untilTick, remainingTicks, daysRemaining }` (lines ~6455–6500).
  - The milk `fatPct`/`proteinPct` are copied into the herd record (`src/farmbench/engine/livestock-tick.ts`, `finalHerd` `milkFatPct`/`milkProteinPct` at night).
- `parlourCrew` (`observe.ts#BuildObservation.parlourCrew`) carries `scc`, `tankTempC`, `milkingsDue/Done/Missed`, `withdrawalTicks`, `mastitisCases` and the parlor machine condition per herd.
- Probe (seed 1, full-season): `obsSample.parlourCrew` = `{ milkingsDue: 2, milkingsDone: 1, scc: 120, tankTempC: 3, mastitisCases: 0, withdrawalTicks: 0, parlorMachine.laidUp: false }`; `obsSample.herdMilk[0]` = `{ milk: { fatPct: 3.47, proteinPct: 2.98 }, tankTempC: 3, dumpShare: 0, coolerWorking: true, milkHold.active: false }`.

## What is broken or missing

1. **The milk lot is invisible in `sales.saleableLots` while 4 other lots exist.**
   `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` does
   `[...state.inventory].filter(qty>0).sort(byId).slice(0, SALES_SLICE_LIMIT)` with `SALES_SLICE_LIMIT = 4` (`observe-views-slices.ts`). Milk lots are minted as `LIV-<herd>-...` and sort after the four opening `L-00x` lots, so the slice drops them.
   Probe (seed 1): after collecting a 500 lb milk lot, `sales.saleableLots` contained **0** milk lots (only the opening diesel lot); `obsSample.saleableMilk: 0`.

2. **The quote is wrong if a milk lot does reach the slice.**
   The same builder derives `basePriceCentsPerUnit` from `state.market.pricesCents[lot.productId]` (no milk price → 0), applies the crop grade table to the milk label (`grade` `standard` → `gradeDiscountRate 0.28`), and clamps `netQuoteCentsPerUnit` to 1. Probe with a synthetic milk-only inventory: `{ cropId: 'milk', base: 0, grade: 'standard', gradeDiscountRate: 0.28, netQuote: 1, enablingTool: 'sell_spot' }` — versus the real sale quote of 19 c/lb × 0.963 = ~18.3 c/lb and the real enabling tool `sell_product`.

3. **No predicted grade or settlement multiplier anywhere in observation/`get_dairy_status`.**
   `manage_dairy action=get_dairy_status` (`src/farmbench/tools/registry/animal-care.ts`) returns `scc`, `tankTempC`, `dumpShare`, `holdsTarget`, `milkHold`, but not the component/SCC multiplier or `milkGrade` that settlement will apply; the agent only sees `milkGrade`/`netPriceMultiplier` after calling `manage_livestock action=collect`. The same map exists in `src/farmbench/engine/dairy-operations.ts#milkComponentPricing` and could be published.

## Fixes

- Build the milk sale quote through `src/farmbench/engine/dairy-operations.ts#milkComponentPricing` (base catalog price × lot `netPriceMultiplier`), not the crop grade-discount table; set `enablingTool: 'sell_product'`; surface `grade`, `scc`, `fatPct`, `proteinPct`, `netPriceMultiplier` on the lot view.
- Do not let opening inventory crowd livestock lots out of `sales.saleableLots` (either raise/partition the slice or sort saleable lots by value/priority).
- Publish the derived `grade` and `netPriceMultiplier` in `get_dairy_status` and the dairy herd observation.

