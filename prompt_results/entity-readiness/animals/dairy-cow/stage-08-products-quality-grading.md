# Stage 8 — Products and quality grading

**Stage verdict: Partially functional (technical).** Wood-curve output, Class III/component pricing, SCC premium/penalty, grade derivation and warm-tank/withdrawal blocks are live at settlement; grade and components are computed but not persisted on the lot. Evidence class: `source-verified` unless marked.

## Evidence matrix

| Claim | Evidence | Source symbol / line | Class |
|---|---|---|---|
| ~25 product units/day, milk 42¢/lb from catalog | product/animal catalog | `animals.json:122`; `src/farmbench/catalog/data/products` (milk base price) | source-verified (catalog) |
| Wood-curve lactation output drives units | `dailyMilkKg` → `productUnitsPerHead` | `dairy-operations.ts:53-65`; `livestock-tick-helpers.ts:513-539` | source-verified |
| 305-day / RHA arithmetic constants | `CALIBRATED_DAIRY` | `calibrated-livestock.ts:119-136` | source-verified |
| Class III 1750–1950¢/cwt, protein 3.1% @210¢/lb, butterfat 3.8% @245¢/lb | calibrated table + adjustment fns | `calibrated-livestock.ts:125-129,159-184`; `dairy-operations.ts:539-542` | source-verified |
| Components derived from persisted lactation day/SCC/mastitis; not caller labels | `deriveMilkComponents` + callers | `dairy-operations.ts:508-536`; `registry-livestock.ts:884-892`; `registry-livestock-sales.ts:727-735` | source-verified |
| SCC +40¢/cwt ≤100k, −75¢/cwt 350–500k, reject ≥750k | `sccPriceAdjustmentCentsPerCwt` | `calibrated-livestock.ts:130-135,191-225` | source-verified |
| Premium/standard/utility grade computed from priced multiplier | `milkGrade` | `dairy-operations.ts:363-386` | source-verified |
| Grade/components **not persisted on the inventory lot** | collect lot shape | `registry-livestock.ts:916-964,979-993` (DC-12) | source-verified |
| Temperature/withdrawal block before grading at collect and sale | unified gate | `registry-livestock.ts:787-882`; `registry-livestock-sales.ts:542-609` | source-verified |
| Caller price args rejected; grade/pricing cannot be overridden | sale handler | `registry-livestock-sales.ts:282-295,268-281` | source-verified |

## Full end-to-end trace

| Hop | Detail | Source |
|---|---|---|
| Public tool / action + exact schema | `manage_livestock action:collect {product:'milk',unit,inventoryLotId,animalIds,tankTempC}` (caller `tankTempC` reported ignored); `sell_product {product:'milk',quantity,channel,...}` — any price arg is rejected. `manage_dairy get_dairy_status` publishes tank/dump state. | `livestock.ts:16`; `registry-livestock.ts:994-999`; `registry-livestock-sales.ts:268-295` |
| Registration / availability predicate | `collect` via `manage_livestock` (herd required); `sell_product` in `LIVESTOCK_ONLY_TOOLS` (livestock domain required). Single registrations. | `livestock.ts:18`; `registry.ts:485-516` |
| Handler | `collectLivestock` checks parlor, withdrawal, per-cow `saleGateForHerd`, `milkAndBlock` (persisted tank), derives/prices components, books value and lot, stamps `lastMilkDay/Year`, `missedMilkings=0`. `sellLivestockProduct` re-derives from herd state, applies net multiplier, dump share and spoilage, settles cash/receivable. | `registry-livestock.ts:723-1001`; `registry-livestock-sales.ts:258-...` |
| Engine mutation | `herd.productUnits` decremented; inventory lot minted; ledger inventory debit / livestock_sales credit; on sale, inventory decrement + cash/receivable + ledger sale entry. | `registry-livestock.ts:917-964`; `registry-livestock-sales.ts:917-...` |
| Scheduler / Night caller | Product units accrue every tick in `advanceHerdForTick`; Night resets missed milkings and applies mastitis; collect/sell are synchronous agent actions. | `livestock-tick.ts:1032-1049,681-704` |
| Persisted state + invariants | Lot quantity/value safe integers; `productUnits`/`manureKg` non-negative; grade not stored (DC-12); ledger balanced. | `registry-livestock.ts:909`; `invariants-livestock.ts:265-273`; `ledger.ts` |
| Observation / alert | Collect/sell tool data publishes `milkFatPct`, `milkProteinPct`, `componentMultiplier`, `sccDiscount`, `netPriceMultiplier`, `milkGrade`, `scc`; `get_herd_status` publishes components/SCC/tank. | `registry-livestock.ts:979-993`; `registry-livestock-sales.ts:1002-1023` |
| Ledger / NAV settlement | Collect is ledger-neutral (inventory debit, livestock_sales credit); sale applies `milkSettlementValueCents` and dump/spoilage factors, posts cash/receivable once. | `dairy-operations.ts:605-613`; `registry-livestock-sales.ts:745-795,1002+` |
| Exact source symbols | `dailyMilkKg`, `woodLactationYieldLbPerDay`, `deriveMilkComponents`, `milkComponentPricing`, `milkSettlementValueCents`, `milkGrade`, `sccPriceAdjustmentCentsPerCwt`, `milkAndBlock`, `tankDumpShare` | as cited above |
| Evidence class | `source-verified`; prices from catalog are `source-verified` catalog data | — |

## Gate notes

- **Exposed/Reachable/Executed PASS**: collect/sell are single registrations, reachable after a herd exists and a parlor/robot is delivered.
- **Effective PARTIAL**: price truth is state-derived; grade not persisted on lot (DC-12); antibiotic screen dead (DC-03).
- **Observable/recoverable PASS**: grade/pricing disclosed; rejection codes specific; retry after clearing blocks.
- **Settled/durable PASS**: cash/receivable/inventory posted once; ledger balanced.
- **Repeatable/economical PARTIAL**: repeat sales work; no dairy-specific price-path economics measured.

Runtime behaviour was **not re-probed**.
