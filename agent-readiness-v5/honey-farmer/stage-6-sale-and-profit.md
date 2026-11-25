# Stage 6 — Sale and profit

## Intent

Honey lots must settle into cash through valid buyer channels, honoring grade, standing, capacity, withdrawal, traceability, oversupply, and carryover. The apiary-only year must be economically feasible. Design references: [[enterprise-economics#Enterprise economics#Apiary quality]], [[marketing-channels#Marketing channels#Direct channels]], [[events-markets#Markets and risks#Markets and prices]], [[compliance-trade#Compliance and trade integrity#Food safety]], [[finance#Finance and capital#Ledger]], and [[scoring#Scoring and benchmark#NAV and outcomes]].

## Readiness matrix

| Dimension | Status | Evidence |
|---|---|---|
| Exposed | Partial | `sell_product` is registered, but `sell_direct` rejects honey and `trade_with_neighbour` bypasses honey gates. |
| Reachable | Partial | Canonical opening can sell through a zero-head layer record; a true apiary-only state cannot see/invoke `sell_product`. HF-22. |
| Functional cash settlement | Works | Product sale decrements inventory and posts balanced cash/inventory/sales entries. Runtime-probed. |
| Discovery | Partial | Buyer caps and expected netback are not exposed before sale; auction description implies differentiated pricing that does not exist. |
| Prerequisites | Broken | Normal path enforces withdrawal/standing/cap, but neighbour trading ignores all honey-specific prerequisites. HF-20. |
| Capacity | Partial | Reliable cap 500 lb, preferred 2,000 lb, watch 100 lb; oversize requests are rejected rather than partially filled. |
| State mutation | Works, with integrity defects | Inventory, cash, ledger, counterparty standing, and chain evidence mutate; unsafe neighbour sale mutates during withdrawal. |
| Night settlement | Partial | Spot sales pay immediately; honey carryover/oversupply do not settle automatically at Night. |
| Economics | Broken | Double grade discount, untraceable fines, dead oversupply discount, and no direct-honey channel make revenue too low. |
| 365-day feasibility | Fails | Both seed-1 apiary-only years were materially unprofitable. |

## Normal sale path

`sellLivestockProduct` at `src/farmbench/tools/livestock/registry-livestock-sales.ts:190`:

- validates product and integer quantity;
- filters matching inventory lots;
- runs residue/foreign-matter testing;
- enforces honey withdrawal and buyer standing/capacity;
- computes revenue from catalog base × buyer multiplier × product quality;
- decrements inventory pro rata;
- posts cash/receivables, inventory relief, and livestock-sales P&L;
- updates counterparty reputation.

Honey is explicitly exempted from the source-herd requirement at `:120`, so the handler itself does not need cattle or poultry. The registry availability gate is the problem.

### HF-22 — `sell_product` is livestock-domain gated

`LIVESTOCK_ONLY_TOOLS` includes `sell_product` at `src/farmbench/tools/registry.ts:467`; `availableToolsForState` requires `hasDomain(state,'livestock')` at `:496`. `activeDomains` sets livestock only when `state.livestock.length > 0` (`active-domains.ts:13`), while apiary sets only `apiary`/`bees`.

Runtime synthetic public-API boundary probe with `livestock:[]` and a live apiary:

- available relevant tools: `manage_bees`, `trade_with_neighbour`;
- `sell_product` invocation: `PHASE_NOT_ALLOWED`.

The canonical opening's layer record masks this because selling all 60 head leaves a zero-head herd record, so `livestock.length` remains 1. That is a hidden dependency on a poultry record, not a clean apiary-only design. **Exact fix:** remove `sell_product` from `LIVESTOCK_ONLY_TOOLS` and gate by mapped product/source domain (`apiary` for honey), or add a dedicated `sell_honey` tool.

### HF-20 — neighbour trade bypasses every honey gate

`trade_with_neighbour` at `src/farmbench/tools/registry/community.ts:136` accepts any catalog product, finds an inventory lot, computes a neighbor-standing price, and posts cash. It does not call:

- `apiarySaleBlocked`;
- `buyerChannelGate`;
- `honeyQualityMultiplier`;
- `residueTestOutcome`;
- `traceabilityComplete`;
- oversupply/carryover settlement;
- the livestock-domain availability gate.

Runtime proof: after `sell_product` returned `HONEY_WITHDRAWAL_ACTIVE` for 3 lb, `trade_with_neighbour` sold the same 3 lb for 1,506¢ while the other colony's 56-day withdrawal was active. **Exact fix:** route all product sales through one authoritative sale-gate service. Honey must use integer lb, lot-specific hold, traceability, buyer standing/capacity, grade, and oversupply terms regardless of counterparty.

### HF-29 — global withdrawal blocks unrelated clean lots

`apiarySaleBlocked` (`food-safety.ts:280`) checks whether **any** colony has an active withdrawal, not whether the sold lot is held. The normal sale path never reads `lot.lotHoldUntilTick`. Harvest also rejects all harvestable colonies if any has honey in withdrawal, so the per-lot stamp is effectively unreachable for affected honey.

Runtime normal sale of a previously clean lot was blocked by a new treatment on another colony. **Exact fix:** stamp each lot from its source colonies at extraction and enforce `lotHoldActive(lot, tick)` at sale. Remove the global any-colony block.

### HF-23 — honey lots are untraceable

`traceabilityComplete` (`food-safety.ts:182`) requires an origin, seed lot, harvest report, processed source, or explicit origin object. Harvest lots have only id/product/quantity/unit/value/grade plus optional hold; chain-audit rows live on colonies, not the lot. Runtime sale data repeatedly said `lotId:'UNTRACEABLE'`.

Untraceable lots face 20% foreign-matter risk (`food-safety.ts:95`) and a 30,000¢ fine. Full-year fines were 130,000¢ and 377,500¢. **Exact fix:** add an origin/lineage object to harvested honey lots containing source colony ids, extraction day/tick, apiary season chain id, and audit references; make `traceabilityComplete` recognize that evidence.

## Pricing and buyer channels

### HF-17 — grade is applied twice

Harvest values the lot with `lotGradeMultiplier` at `registry-apiary-harvest.ts:234`. Sale then multiplies catalog base by:

- apiary honey grade (`honeyQualityMultiplier`, `registry-livestock-sales.ts:149`);
- lot grade (`lotQualityMultiplier`, `:323`);
- buyer standing (`honeyGate`, `:634`);

and clamps the combined product multiplier to a 0.25 floor at `:338`.

Runtime processing lot: 11 lb booked at 2,200¢; sale of 10 lb returned 1,275¢ revenue against 2,000¢ book value and reported `productQualityMultiplier:0.25`. The 0.4 grade haircut was effectively squared and then floored. **Exact fix:** choose one owner. Prefer selling the lot's settled value pro rata and applying only buyer standing/friction, or store ungraded base value at harvest and apply one grade multiplier at sale. Add `revenueCents ≈ lot.valueCents` modulo friction.

### Buyer standing and capacity

`buyerChannelGate` (`apiary-quality.ts:813`) blocks suspended sellers and caps quantity. Sale maps bands to 2,000 / 500 / 100 lb at `registry-livestock-sales.ts:625`. A request above the cap is rejected with `saleableLb`, not partially sold. That is usable but forces the agent to split manually.

`derivedApiaryBuyerStanding` ignores caller upgrades, but it counts booking-only settlements as delivered; see Stage 4/HF-6.

### HF-36 — auction has no distinct economics

The honey `auction` channel is season-gated but uses the same 500¢ catalog base and normal sale formula as spot (`registry-livestock-sales.ts:259`–`:297`, `:704`). The description says “seasonal auction channel” without a fee, bid spread, or price difference. **Exact fix:** implement a seeded auction bid/fee or describe it as a seasonal spot alias.

`sell_direct` is not an alternative: `speciesForLivestockProduct('honey_extracted')` is null and no direct channel lists honey, so the channel acceptance check rejects it (`tools/registry/market-channels.ts:292`).

## Oversupply and carryover

`resolveHoneyOversupply` (`bees.ts:346`) and `HONEY_OVERSUPPLY_DISCOUNT_SHARE=0.25` are pure helpers. `withHoneyOversupplyOnLot` has no production caller. `honeyStorageEconomics` charges only when the agent explicitly calls storage with caller-selected quantities/weeks; there is no nightly carryover accrual and normal honey sale ignores the discount. HF-9 contains the exact fix.

## 365-day economics

The audit driver used six colonies, public input orders, daily care, Evening harvest, and normal `sell_product`; it did not use neighbour trading to rescue revenue.

| Metric | No contract | Fallback booking |
|---|---:|---:|
| NAV profit | −3,279,284¢ | −3,519,166¢ |
| Ledger net | −891,326¢ | −1,131,169¢ |
| Honey revenue | 20,750¢ | 17,885¢ |
| Pollination revenue | 0¢ | 1,814¢ |
| Feed + chemical + labor + veterinary | 57,840¢ | 49,143¢ |
| Foreign-matter fines | 130,000¢ | 377,500¢ |
| Surviving colonies | 5 | 5 |

Direct apiary income before fixed costs/fines was approximately −37,090¢ and −29,444¢ respectively. The fallback booking reduced honey output and increased fines, so it made the year worse.

Whole-farm NAV also reflects retained starting fleet/structures and lease. A future persona reference should liquidate or explicitly allocate those assets. Even with a clean balance-sheet allocation, the current honey revenue does not cover direct apiary costs.

## Verdict

Honey can become cash, but the sale layer is **not safe or economically faithful**. A neighbour escape bypasses withdrawal and quality, true apiary-only states lose the normal sale tool, lots are untraceable, grade is double-applied, and oversupply/carryover do not settle. The fixed-seed 365-day apiary strategy is **not profitable**.
