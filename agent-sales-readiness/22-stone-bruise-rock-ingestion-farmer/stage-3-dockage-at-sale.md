# Stage 3 — Dockage at sale

The agent needs the bruise dockage to reduce the price actually paid for root crops, and needs caller-supplied prices to be rejected in favour of the engine quote. The price-integrity side is solid: `sell_spot` refuses a caller `priceCents`, and the lot's own settled value (which embeds dockage) feeds `settledLotPriceCents` with a graded engine-quote floor. But two pricing seams weaken the transmission: the lot's book value double-docks, and the "market floor for premium-signalled lots" can erase the per-unit dock on a non-discount grade, leaving only the smaller lot quantity to lower cash.

## What works

- `sell_spot` rejects any caller `priceCents` with `INVALID_SALE` (`src/farmbench/tools/registry/markets.ts#marketsToolEntries:185-194`: "spot price is engine-controlled"). `settle_elevator` accepts `priceCentsPerBu` for compatibility but never uses it for lot settlement (`tools/registry/logistics.ts:619-627`). [[lat.md/tool-catalog#Markets and logistics]] [[lat.md/events-markets#Markets and prices]]
- The tool builds `settledPricing` from the lot's `valueCents`/`valueCentsPerUnit`/`settledValueFactor`/`qualityIndex` plus the engine quote and grade (`markets.ts:440-473`), then calls `sellSpotLot` on the same graded lot id (`markets.ts:515-538`), so drying/shrink/grade math cannot split across lots.
- `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents:109-192`) is explicitly documented as caller-proof (`:101-108`). Grade haircuts come from `GRADE_DISCOUNTS` (`:22-37`) through `qualityAdjustedPriceCents` (`:61-69`) and `gradeDiscountFromPriceCents` (`:48-54`); a premium grade/factor/index can realize above the market quote, but a caller mark cannot. [[lat.md/enterprise-economics#Chains and sale paths]]
- Buyer standing is written from the realised revenue: `recordSaleReputation(result.state, 'elevator', result.revenueCents)` (`markets.ts:539-543`), so a smaller dock-adjusted sale moves reputation.

## What is broken or missing for an AI agent

- **Per-unit dockage can be floored away.** For a lot with an explicit non-discount grade (`'US No. 1'`, `gradeDiscountRate = 0`), `premiumSignalled` is true via `explicitGrade && !discountGrade` (`market-sale-paths.ts:162-169`), so the resolved price is `Math.max(docked lot value, gradeAdjustedMarketPrice)` (`:170-178`). If the current market quote exceeds the docked lot value, the agent is paid full market per unit; bruise dockage then reaches cash **only** through the reduced lot quantity (`crop-completion.ts:1081-1085`), not through price. (F-06)
- **Book value overstates the dock.** The lot's `valueCents` multiplies a docked per-unit value by a docked quantity (`crop-completion.ts:1067-1085,1102-1104`; `harvest.ts#harvestToInventory:361`), so NAV carries a squared haircut that the cash sale does not. An agent comparing pre-sale NAV to cash sees a phantom ~`dockage²` gap. (F-05)
- **No dockage line item at settlement.** `sell_spot`'s result data exposes price/friction/reputation but not a `stoneDockageCents` reconciliation, and the lot's `harvestReport` (source of the dockage) has no stone field (`crop-completion.ts:1105-1154`). The agent cannot prove from tool output that stone reduced the paid price. (F-05)
- **Root-crop sale routing is indirect.** `sell_product` is livestock-only and redirects crop products to `sell_spot`/`settle_elevator` ([[lat.md/tool-catalog#Markets and logistics]], `src/farmbench/tools/registry/markets.ts`), so the persona must know to pass the graded `lotId`; the fallback schema does expose `lotId`/`lot_id` for `sell_spot` (`input-schema-fallbacks.json`, `tools.sell_spot`), which is workable but undiscoverable from the tool description (`markets.ts:164-165`).

## How to fix

- Add a `settlementReconciliation` to the `sell_spot`/`settle_elevator` result carrying `lotValueCents`, `stoneDockage`, `gradeDiscount`, `effectivePrice`, and `revenueCents`, so the agent can verify dockage-to-cash.
- Decide one dockage application point. Prefer docking the **price** (`settledValueFactor`) and leaving quantity physically intact, then storing `stoneDockageCents = dockedPriceDelta × quantity`; this keeps NAV and cash consistent and removes the squared book haircut.
- Narrow `premiumSignalled` in `settledLotPriceCents` (`market-sale-paths.ts:162-169`) so a non-discount grade alone does not unlock an above-market price; otherwise a stony `US No. 1` lot is priced as if clean whenever the market quote is higher. Add a seeded test: stony root-crop lot sells for strictly less cash than an otherwise identical clean lot on seed 1.

## Evidence

Source-verified chain: `markets.ts:185-194,440-473,515-543` → `market-sale-paths.ts:22-69,109-192` → `sellSpotLot` (`src/farmbench/engine/markets.ts#sellSpotLot`). Dockage inputs: `crop-completion.ts:893-895,1067-1085,1102-1104` → `harvest.ts:333-377`. Fallback schema: `input-schema-fallbacks.json` `tools.sell_spot` / `tools.settle_elevator`. Runtime `--seed 1` probe unavailable (exited 1), see folder README. [[lat.md/tool-domains#Schema fallbacks]]
