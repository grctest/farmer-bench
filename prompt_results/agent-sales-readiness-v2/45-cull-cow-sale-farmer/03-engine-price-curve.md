# Stage 3 - Engine price curve

Question: trace `defaultCullPriceCentsPerHead` and `cullPriceCurve`; does the curve drive a real quote?

Docs read: `lat.md/livestock.md` (Dairy and processing), `lat.md/livestock-systems.md` (Movement, processing, and reportables; Herd-state settlement), `lat.md/marketing-channels.md` (Direct channels), `lat.md/design-decisions.md` (Determinism first).

## Live caller chain (source-verified)

`src/farmbench/engine/livestock-breeding.ts#defaultCullPriceCentsPerHead` (line 145)
-> `cullValueCents` (line 87, condition factor `0.6 + (score-1)/4*0.4`)
-> callers:
- `src/farmbench/tools/livestock/registry-livestock.ts#liveSaleListedPriceCentsPerHead` (2531) -> `sellLivestock` (2753)
- `src/farmbench/tools/livestock/registry-livestock.ts#cullQuoteForHerd` (2587) -> `sellLivestock` (2758)
- `src/farmbench/tools/registry/quotes.ts#getCullQuote` (458)
- `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` (1561)
- `src/farmbench/tools/registry/animal-care.ts` `cull_livestock` (1068)
- `src/farmbench/engine/livestock-processing.ts#calfPreSaleQuote` (1082)

`src/farmbench/engine/livestock-ration.ts#cullPriceCurve` (line 1451, class multipliers `dairy_cow 0.6, open_cow 0.72, spent_hen 0.25, lame_ewe 0.55, aged_sow 0.4, prime 1`, minus 5%/month late, capped at 50%)
-> callers:
- `sellLivestock` (2781) - settlement
- `cullQuoteForHerd` (2600) - quote
- `getCullQuote` (464) - quote
- `buildSalesObservationSlices` (1570) - observation
- `src/farmbench/tools/livestock/registry-livestock-followups.ts` (1261, 1265) - a quote readout

So both helpers have live callers and the curve is not dead code.

## What works (runtime-probed, seed 1)

- The curve is authoritative at `sellLivestock` settlement: dairy-cull patch -> `sellPrice 57,437`, `cullClass 'dairy_cow'`, `cullMultiplier 0.51` (= 0.6 x (1 - 3 x 0.05)). That is exactly `111,840 x 0.51 x procedure(1) x welfare(1.007)`.
- Base price is state-derived from herd weight/condition, not caller price: opening layer -> `defaultCullPriceCentsPerHead = round(2 kg x 75 c/kg x 0.8) = 120`; sale reported `124` after the welfare multiplier `1.034`.
- A caller cannot upgrade the class: `sellLivestock` accepts a caller `cullClass` only when its `CULL_CLASS_DISCOUNT` is *lower* than the state class (lines 2764-2780) and echoes `rejectedCullArgs` otherwise.

## What is broken or missing for an AI agent

1. **The base table is a hard-coded provisional copy, not a catalog read.** `DEFAULT_CULL_WEIGHT_KG` and `DEFAULT_CULL_PRICE_CENTS_PER_KG` live in `livestock-breeding.ts`; the catalog's own `cull-cow` product is `140,000` cents/head (`src/farmbench/catalog/data/products/livestock.json`), and 140,000/600 = 233 - the table mirrors the catalog but no shared authority binds them. A catalog edit changes the processed lot price but not the live cull price. Only `spent-hens` is read live (as a floor) by `catalogSpentHenPriceCents` in `registry-livestock.ts`.
2. **Double discount for dairy.** `DEFAULT_CULL_PRICE_CENTS_PER_KG.dairy_cow = 233` is already the cull-cow price, and `cullPriceCurve` discounts the `dairy_cow` class another 0.6 plus lateness. A 600 kg dairy cull therefore sells at ~57k cents while `cull_livestock` pays the undiscounted 111,840 (probe P1). The same animal is worth 2x depending on the tool.
3. **`get_cull_quote` quotes a class the herd does not have.** Probe P1: spent-hen herd -> `get_cull_quote` says `prime, 120 c/head`, naming `cull_livestock`; `cull_livestock` actually pays `105 c/head` (base, no curve). The quote tool cannot see the herd's real class.
4. **The observation quote has no catalog floor / procedure / welfare.** `buildSalesObservationSlices` calls `defaultCullPriceCentsPerHead` and `cullPriceCurve` only; spent-hen herd -> `readQuoteCentsPerHead: 25` vs settled `152` (sell) / `102` (cull).
5. **`cull_livestock` ignores the curve.** It imports `cullClassForHerd` for an advisory string only (`cullClass: cullAssessment.cullClass`) and prices with `defaultCullPriceCentsPerHead` (`registry/animal-care.ts`, lines 1068-1086, 1117, 1132). Docs (`lat.md/livestock.md#Dairy and processing`) describe this as intentional, but it makes the curve non-authoritative for one of the two public cull outlets.

## How to fix

- Create one `cullQuoteCentsPerHead(state, herd, head, opts)` in `engine/` that composes catalog base -> class curve -> procedure -> welfare -> transport, and call it from all five surfaces (`sellLivestock`, `cull_liveLivestock`, `getCullQuote`, observation, `send_to_processing`).
- Source `DEFAULT_CULL_PRICE_CENTS_PER_KG` from the catalog `cull-cow`/`spent-hens` product rows at load time (register the provisional band in `PROVISIONAL_REGISTER`), or assert equality with a catalog-backed check.
- Decide one dairy policy: either the curve's `dairy_cow: 0.6` is right (then `cull_livestock` must apply it) or it is a double discount (then remove it). Do not leave both.

## Evidence

- source-verified: `livestock-breeding.ts#cullValueCents`/`defaultCullPriceCentsPerHead`; `livestock-ration.ts#cullPriceCurve`; all callers listed above.
- runtime-probed (P1, seed 1): spent hen -> observation 25, `get_cull_quote` 120, sell 152, `cull_livestock` 105 (payout 102); dairy patch -> sell 57,437 (multiplier 0.51) vs `cull_livestock` 111,840 vs `get_cull_quote` 111,840.
- committed-artifact: `docs/reference/scripted-year-baseline.json` `mechanicScenarios[livestock_cull_auction]` (seed 1) records the `cull_livestock` payout landing as `targetValueFlowCents: 116` on cash.
