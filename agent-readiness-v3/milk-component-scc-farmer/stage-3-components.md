# Stage 3 — Components: fat/protein derivation and component pricing

## Intended behavior (lat.md)

`lat.md/livestock.md#Dairy and processing`: "Milk components are derived and priced by `deriveMilkComponents` and `milkComponentPricing`, with `milkSccDiscountFactor` discounting high cell counts"; calibrated Class III bases and 3.1% protein / 3.8% butterfat gates live in `CALIBRATED_DAIRY` (`proteinBasePct`, `butterfatBasePct`, `proteinAdjustmentCentsPerLb`, `butterfatAdjustmentCentsPerLb`). The persona's edge is deriving fat and protein and selling into premium component gates.

## What works now

- `deriveMilkComponents` (`src/farmbench/engine/dairy-operations.ts:373-401`) computes fat/protein from lactation stage, SCC drag and mastitis cases, clamped to 2.5-5.5% fat and 2.4-4.2% protein. It is called on both the collect path (`tools/livestock/registry-livestock.ts:759-763`) and the settlement path (`tools/livestock/registry-livestock-sales.ts:530-538`).
- `milkComponentPricing` (`dairy-operations.ts:481-506`) -> `milkSettlementMultiplier` (`:410-453`) applies calibrated protein/butterfat adjustments against `MILK_CLASS_III_BASE_CENTS_PER_CWT` (midpoint of the 1750-1950 c/cwt band, `:404-407`) and the SCC adjustment, clamped to 0.7-1.25.
- `milkGrade` (`dairy-operations.ts:228-251`) labels premium/standard/utility from the same net multiplier plus fat/protein/SCC reasons; it is returned in collect and sell result data (`registry-livestock.ts:858-862`, `registry-livestock-sales.ts:718-720`).
- Probe (seed 1): day-2 collect reported `fat 3.2`, `protein 2.9`, `componentMultiplier 0.898`, `sccDiscount 1.022`, `netPriceMultiplier 0.917`, grade `standard`; the multiplier rose monotonically to `0.963` by day 101 as lactation stage lifted components. Settlement paid `revenueCents 2182` on a 53 lb lot with `bookValueCents 2226` — i.e., low components reduced cash once.
- Collect books an inventory lot at catalog value (`milkCollectValueCents`, `dairy-operations.ts:456-467`) and settlement applies the multiplier once (`milkSettlementValueCents`, `:470-478`), so the multiplier is not compounded (the post-v2 F18 fix is verified live).

## What is broken or missing now

**M11 — Component quality is not an agent decision.** The only inputs to `deriveMilkComponents` are `daysInMilk`, `scc` and `mastitisCases`. No public tool accepts a fat or protein target, and breeding/genetics and ration formulation are explicitly out of scope for this persona. Fat/protein therefore progress deterministically with lactation stage (3.2% -> 4.0% fat, 2.9% -> 3.15% protein) and can only be dragged down by high SCC or mastitis. The "component specialist" cannot actively improve components; it can only avoid degrading them.

**M3 — Components are invisible until after the load is committed.** As documented in stage 1, `milkFatPct`/`milkProteinPct` are never persisted on the herd, so `milk_test` and all status tools return `null`. The agent sees the derived values only in the collect/sell result payload.

**M1 — The kg-quantity crash blocks the processing branch.** The advertised `manage_livestock collect ... unit:'kg'` path (`registry-livestock.ts:633-648,817-835`) rounds the kg quantity to 2 decimals (probe: 24.04). `assertStateInvariants` requires every inventory quantity to be a safe integer (`src/farmbench/engine/state/invariants.ts:849-963`), so the **next `end_phase` throws** `TypeError: state contains a negative or unsafe quantity: inventory.LIV-...quantity=24.04`. The processor accepts milk lots (`value-added-processing.ts:36-50,338-370`) but the agent cannot reach it with a state that survives a tick.

**M9 — Processor capital is out of reach with a dairy setup at seed 1.** `build_processing_line kind=cheese` returned `INSUFFICIENT_FUNDS` after buying a used parlor (4.5M) and 10 cows (2M) from the 10M opening cash; a new parlor plus cows is also unaffordable. The documented "collect kg -> process -> sell finished lot" chain is not reachable in the same season unless the agent skips the parlor or uses financing creatively.

**Design mismatch.** `milkGrade`'s "premium" reasons use `MILK_REFERENCE_FAT_PCT = 3.5` / `MILK_REFERENCE_PROTEIN_PCT = 3.0` (`dairy-operations.ts:359-361`), while pricing gates use 3.8%/3.1% (`calibrated-livestock.ts:126-130`). A load can be priced above the Class III base yet still be labelled `standard` because of the different reference. Probe: at day 101 `net 0.963` but grade still `standard`.

## Exact fixes

1. Make kg lots invariant-valid: in `collectLivestock` (`registry-livestock.ts:817-820`) either keep the lot quantity in whole lb (the canonical product unit) and convert only at the processor, or store a separate integer milli-kg quantity. Add a dispatcher regression test: collect milk with `unit:'kg'`, then `end_phase`, assert no throw.
2. Persist `milkFatPct`/`milkProteinPct` on the herd each Night (stage 1 fix 1) and surface them in `milk_test` before any collect.
3. Align `milkGrade` reasons with the calibrated 3.8%/3.1% bases, or document that grade uses the legacy reference so the two labels are not conflated.
4. Make the processor reachable: lower the cheese-line capital requirement or let a financed line be bought before/independent of the parlor, and name `build_processing_line` in the collect result when a kg milk lot is minted.
5. Accept an explicit `targetFatPct`/`targetProteinPct` breeding-or-feed lever only if in scope; otherwise document in `lat.md/livestock.md` that components are derived, not chosen, and relabel the persona as a "component protector" rather than a component selector.
