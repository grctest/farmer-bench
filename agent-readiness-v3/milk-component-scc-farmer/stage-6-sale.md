# Stage 6 — Sale: raw-milk lot minting and component-priced settlement

## Intended behavior (lat.md)

`lat.md/livestock.md#Dairy and processing` adds "processing ... sale and auction paths". `lat.md/crop-operations.md#Value-added processing`: "`manage_livestock` collect with `unit: 'kg'` mints the gate-valid raw milk/meat lots the processor accepts." `lat.md/enterprise-economics.md#Chains and sale paths`: sale paths resolve a lot's settled value and apply an extended grade table so premiums reach cash and caller prices cannot override them. `lat.md/compliance-trade.md#Food safety`: residue tests and withdrawal periods gate animal and crop sales. The persona sells component-priced milk with withdrawal gates on treated milkers.

## What works now

- `manage_livestock action=collect` with `product:'milk'` books a ledger-neutral inventory lot and returns derived components, multiplier and grade (`tools/livestock/registry-livestock.ts:620-865`). Probe (seed 1, day 2): 53 lb lot, `valueCents 2226`, `netPriceMultiplier 0.917`, grade `standard`.
- `sell_product` for milk settles against the lot, applies the component/SCC multiplier once and spoilage once, checks residue/welfare gates, and posts cash (`tools/livestock/registry-livestock-sales.ts:396-600,609-720`). Probe: `revenueCents 2182`, `bookValueCents 2226`, `milkComponentMultiplier 0.898`, `milkSccDiscount 1.022`, `milkNetPriceMultiplier 0.917`, `milkSpoilageShare 0`, `milkGrade standard`, `netRevenueCents 2177`. The next `end_phase` succeeded — this path is stable.
- The withdrawal gate is enforced in collect (`checkLivestockSaleAllowed`, `saleGateForHerd` at `registry-livestock.ts:663-695`) and the processor (`matchingWithdrawalActive`, `value-added-processing.ts:364`).
- `unit:'kg'` minting is gated to products whose catalog base price is in lb and normalizes the product id via `rawInputProductId` (`registry-livestock.ts:633-648`); for milk the lot product id stays `milk`, which is one of the processor's accepted input ids (`value-added-processing.ts:36-50,168-173`).

## What is broken or missing now

**M1 — The kg lot is not invariant-valid and hard-crashes the season.** At `registry-livestock.ts:817-820` the kg quantity is `Math.round((stockUnits / LB_PER_KG) * 100) / 100` (probe: 24.04), while `assertNonNegative` in `src/farmbench/engine/state/invariants.ts:849-963` requires `Number.isSafeInteger` for every inventory quantity. The next `end_phase` throws `TypeError: state contains a negative or unsafe quantity: inventory.LIV-H-002-0-2-morning-15.quantity=24.04` through `runScheduler -> runTick`. This reproduces with no sell at all, so the advertised processor input path is unusable.

**M1 residual — `sell_product` cannot recover from a kg lot.** Passing the returned `quantity` and `unit:'kg'` back to `sell_product` produced `INVALID_SALE` and left the fractional lot in state; the season still crashed on the next phase. Agents that follow the documented `unit:'kg'` advice lose the run.

**M9 — Processor capital and lead time block the chain at seed 1.** `build_processing_line kind=cheese` returned `INSUFFICIENT_FUNDS` after the parlor and herd purchases. There is no staged, seeded path in which a milk-quality agent can reach the processor within the 365-day horizon without giving up the parlor.

**M5 (adjacent)** — An SCC-dumped collect returns `SCC_DUMPED` with `dumpedUnits` but leaves the milk units decremented; the agent loses the load with no sale and no recovery tool beyond waiting for natural SCC decay.

**M2 (adjacent)** — A residue test is applied to milk (`food-safety.ts:14-22` includes `milk`) and can fine the farm, but because withdrawal is blocked at collect/processor first, the sale-side test is largely redundant for an agent that obeys gates.

## Exact fixes

1. Emit an integer quantity for kg lots (e.g. store whole grams or milli-kg, or keep the canonical lb quantity and convert at the processor boundary) at `registry-livestock.ts:817-835`; add a replay regression test that collects kg milk and advances a full day.
2. Make `sell_product` accept the kg lot it was just given (`quantity`, `unit:'kg'`, `inventoryLotId`) without `INVALID_SALE`, and consume it by id rather than by a unit string that differs from the lot's.
3. Reduce cheese/butter line capital or provide a dairy-specific financing path so the processor is reachable after buying a parlor and herd; name `build_processing_line` as an enabling tool in the collect result when `unit:'kg'` is used.
4. Return a structured `quality` block with `fatPct`, `proteinPct`, `scc`, `netMultiplier`, `grade` and `dumpedUnits` from both collect and sell so an agent can verify component pricing after every load.
