# Findings and fixes

Severity-ranked findings from the wool/fish/carcass audit. Every finding cites
a file/symbol pair with its live-caller chain, or a fixed-seed (`seed: '1'`)
probe result. Probe scripts were throwaway files under `/tmp/opencode`; their
commands are described in each stage document.

## Summary

| Id | Severity | Area | One-line |
|----|----------|------|----------|
| F-01 | High | Orientation | The 900-char sales budget deletes every slice; `Observation.sales` is always undefined |
| F-02 | High | Orientation | Animal-product lots quote 0/1 cent and point at `sell_spot` |
| F-03 | High | Tool surface | `sell_product`, `sell_fish`, `send_to_processing` do not advertise their required quantity |
| F-04 | High | Dressing | `process_livestock` mints carcass lots at full live weight |
| F-05 | High | Grade | Auction multiplies per-head catalog prices by live weight |
| F-06 | High | Grade | Depleted lots stay in inventory and drag later grades |
| F-07 | Medium | Product | `fish` is not a catalog product |
| F-08 | Medium | Fish | The harvest work order has two owners and can strand the pond |
| F-09 | Medium | Reachability | `sell_product` is gated on a herd, not on product inventory |
| F-10 | Medium | Fish | Pond care/aerate/treat require a hired worker |
| F-11 | Medium | Dressing | Three unnamed dressing authorities (none / 0.74 / 0.62–0.74–0.72) |
| F-12 | Medium | Wool | `WOOL_KG_PER_HEAD` is dead; the live yield is 8 lb |
| F-13 | Medium | Wool | `WOOL_CENTS_PER_LB` is only a cap; the catalog settles |
| F-14 | Medium | Carcass | The layer carcass grade is published but not paid |
| F-15 | Medium | Orientation | No pre-sale carcass grade or dressing readout |
| F-16 | Low | Wool | The fleece moisture-taint branch is unreachable |
| F-17 | Low | Fish | Docs say grade-C fish are blocked; the code sells them |
| F-18 | Low | Fish | `FISH_GRADE_MULTIPLIERS` is a published alias with no caller |
| F-19 | Low | Settlement | The fish outlet has no standing or friction parity |
| F-20 | Low | Settlement | Direct channels bypass crop and capacity units for livestock products |

---

## High

### F-01 · The entire sales observation is pruned by its own character budget

**Evidence:** `src/farmbench/engine/observe-views-slices.ts#SALES_SLICE_CHAR_BUDGET`
(900), `#SALES_SLICE_PRUNE_ORDER`, `#boundSalesSlices`; live caller
`src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` ←
`src/farmbench/engine/observe.ts#buildObservation` (line 5338, `salesView` at
4088/4353).
**Probe (seed 1):** unbudgeted projection = 6,681 chars; after budgeting =
`[]` keys. `Observation.sales` is `undefined`.
**Impact:** the agent never sees saleable lots, culls, disposal, auctions or
buyer standing in its prompt. This is the only inventory projection in the
observation.
**Fix:** prune rows/fields instead of whole slices, or raise the budget above the
opening projection; reserve `saleableLots` and `culls`. Add a seed-1 regression
asserting a non-empty `saleableLots` on the opening observation.

### F-02 · Animal-product lots quote at 0/1 cent and point at the wrong tool

**Evidence:** `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`
(base price from `market.pricesCents[lot.productId]`, line 1283; enabling tool
`sell_spot`, line 1363) ← `observe.ts#buildObservation`; price source
`src/farmbench/engine/markets.ts#createMarketState` / `#DEFAULT_PRICE_PROFILES`
(no livestock products) and `#spotQuoteForLot` (returns 0 when the market price
is 0).
**Probe (seed 1):** `fish C base 0 net 1 spot 0 sell_spot`, `wool B base 0 net 1
spot 0 sell_spot`; `market has wool/fish/lamb: false`.
**Impact:** an agent orienting on the sale row believes a wool lot is worth one
cent and is told to use a tool that cannot sell it.
**Fix:** price livestock-product lots from the product catalog
(`speciesForLivestockProduct` / `base_price`) and name `sell_product` /
`sell_fish` for non-crop lots.

### F-03 · The core sale tools do not advertise the arguments they require

**Evidence:** `src/farmbench/tools/registry.ts#fallbackInputSchema` (435) and
`#mutationToolArgKeys` (392-413) filter `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`
keys by the words in each tool description; no `required` array is emitted.
Handlers: `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`
(`qty`/`quantity`, line 635), `src/farmbench/tools/registry/crop-animal-expansion.ts`
(`sell_fish` `quantityLb`, line 685), `src/farmbench/tools/registry/markets.ts`
(`send_to_processing` `headCount`, line 1443).
**Probe (seed 1):** exported schemas contain no `quantity`/`qty` for
`sell_product`, no `quantityLb` for `sell_fish`, and no `head`/`headCount` for
`send_to_processing`.
**Impact:** a provider that respects the advertised closed schema cannot settle
any of the three outlets (defaults are 0 and each handler rejects).
**Fix:** name the quantity in the descriptions, add the keys to
`TOOL_ARG_KEYS_BY_NAME`, and add `REQUIRED_TOOL_ARGS` alternatives for the three
tools.

### F-04 · `process_livestock` mints carcass lots at full live weight

**Evidence:** `src/farmbench/tools/registry/animal-care.ts#process_livestock`
(line 1156, mint at 1332-1340) → `src/farmbench/engine/animal-enterprises.ts#livestockProductLotAmounts`
(160) applies no dressing share for `lb` products.
**Probe (seed 1, 600 kg, catalog prices):** `graded-carcass 1323 lb = 277,830 c`
vs 172,225 c at the processor's 62%; `meat-chicken 171,990` vs 106,616;
`lamb 238,140` vs 147,622.
**Impact:** carcass lots are booked 35–61% above the same animal's processor
value and the overvaluation settles through `sell_product`.
**Fix:** publish `DRESSING_SHARE_BY_PRODUCT` and apply it in
`livestockProductLotAmounts` for carcass-unit products (leave live-basis `pork`
alone).

### F-05 · The live auction treats per-head catalog prices as per-pound

**Evidence:** `src/farmbench/tools/livestock/registry-livestock-depth.ts#auctionBookValueCentsPerHead`
(141-169) computes `base_price.amount_cents × weightLb × 0.74` for every product
unit; live caller `manage_livestock action=auction` (line 269, base at 342).
**Probe (seed 1, opening layer herd, 1 head):** `winningBidCentsPerHead: 538`,
`grossCents: 538`, `netCents: 353` for one spent hen catalogued at 150 c/head.
The same path multiplies `cull-cow`'s 140,000 c/head by ~1,323 lb × 0.74.
`get_cull_quote` / `get_auction_quote` use the correct per-kg basis and disagree.
**Impact:** massive overpayment (and a quote/settlement mismatch) for head-priced
cull products.
**Fix:** branch on `base_price.unit`; use per-head prices directly and apply
dressing only to per-lb products.

### F-06 · Sold-out lots stay in inventory and their grade contaminates later sales

**Evidence:** `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`
inventory map (1301-1329) keeps `quantity: 0` records; lot selection (616) does
not filter quantity; `worstGrade` (653) and `lotFoodSafetyBlock` (619) read the
husks. Live caller: `sell_product` → `sellLivestockProduct`.
**Probe (seed 1):** after a grade-C clip sold out, a fresh grade-A 10 lb clip sold
at `priceCentsPerUnit: 81` instead of 113 (`revenueCents: 830` vs 1,130).
**Impact:** permanent grade/hold contamination for every later sale of that
product (28% loss in the probe).
**Fix:** remove fully sold lots from the mapped inventory (or filter
`quantity > 0` before grade and safety reads).

---

## Medium

### F-07 · `fish` is not a catalog product

**Evidence:** `src/farmbench/catalog/data/products/livestock.json` has no fish
row; `src/farmbench/tools/livestock/registry-livestock-sales.ts#speciesForLivestockProduct`
returns `null` for fish; the only outlet is `src/farmbench/tools/registry/crop-animal-expansion.ts`
`sell_fish` → `src/farmbench/engine/animal-enterprises.ts#sellFish`. Price
authority is `src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER`
(`fish-cents-per-lb`) plus `FISH_CENTS_PER_LB`.
**Impact:** no welfare/certification/buyer-standing stages, no `sell_product` or
`sell_direct` reachability, and the observation cannot quote it.
**Fix:** add a `fish` product row and map it, or explicitly register it as a
bespoke non-catalog product.

### F-08 · The fish harvest work order has two owners and can strand the pond

**Evidence:** `src/farmbench/engine/animal-enterprises.ts#harvestFishPond`
requires `order.status === 'active'` (1317-1327); `createFishHarvestWorkOrder`
(767) books the order; `src/farmbench/engine/scheduler/index.ts` advances and
completes it, skipping only crop settlement (`isFishHarvest`, 2671-2680).
**Impact:** if the scheduler completes the order first, `harvest_fish_pond`
refuses with `WORK_ORDER_NOT_ACTIVE` and no fish lot is minted.
**Fix:** settle the harvest in the scheduler branch, or keep fish harvest orders
out of scheduler dispatch.

### F-09 · `sell_product` is gated on a herd, not on product inventory

**Evidence:** `src/farmbench/tools/registry.ts#LIVESTOCK_ONLY_TOOLS` (1041) and
`#availableToolsForState` (1054-1078); `hasDomain(state,'livestock')` is false
without a herd (`src/farmbench/engine/active-domains.ts#activeDomains`).
**Probe (seed 1):** with a wool lot and no herds, available tools are
`[sell_direct, shear_wool, sell_fish]` - no `sell_product`.
**Impact:** wool/honey/carcass lots lose their primary outlet when the herd is
gone.
**Fix:** gate on livestock-product inventory as well as herds.

### F-10 · Pond care/aerate/treat require a hired worker

**Evidence:** `src/farmbench/engine/animal-enterprises.ts#careForFishPond`
(1472-1480), `#aerateFishPond` (571-580), `#treatFishPond` (633-642) read
`state.labour.workers` and return `WORKER_UNAVAILABLE` otherwise; probe shows the
seed-1 opening has no labour seam. Contrast the owner fallback in
`src/farmbench/engine/labor-system.ts#beeChoreWorkerAvailable`.
**Impact:** an owner-only farm cannot perform any pond husbandry.
**Fix:** add the owner-capability fallback used by bee chores.

### F-11 · Three unnamed dressing authorities

**Evidence:** `src/farmbench/engine/animal-enterprises.ts#livestockProductLotAmounts`
(none), `src/farmbench/tools/livestock/registry-livestock-depth.ts#auctionBookValueCentsPerHead`
(0.74 flat), `src/farmbench/tools/registry/markets.ts` (0.62/0.74/0.72 at
1691/1698/1704, flat sheep at 1713).
**Probe (seed 1, 600 kg feedlot):** 277,830 / 205,592 / 172,225 cents across the
three outlets.
**Impact:** the same animal is worth 61% more depending on the outlet; no
observation can explain the difference.
**Fix:** one exported dressing table shared by every outlet, with a parity test.

### F-12 · `WOOL_KG_PER_HEAD` is dead

**Evidence:** `src/farmbench/engine/animal-enterprises.ts#WOOL_KG_PER_HEAD`
(line 33) has no caller (grep across `src/farmbench`); the live yield is
`src/farmbench/engine/livestock-husbandry.ts#WOOL_LB_PER_SHEEP_SHEARING` (8 lb)
read by `#shearingYield` → `#applyWoolClip`.
**Impact:** the documented wool economics (3.5 kg) is not what the engine pays
(8 lb ≈ 3.63 kg).
**Fix:** use the constant in `shearingYield` or delete it and fix the docs.

### F-13 · `WOOL_CENTS_PER_LB` is only a cap

**Evidence:** callers `src/farmbench/engine/animal-enterprises.ts#shearWool`
(286) and `src/farmbench/tools/registry/animal-care.ts` (658) set lot book value;
settlement `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`
→ `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` takes the
minimum of book and the catalog quote (`products/livestock.json` wool = 113).
**Impact:** the constant cannot raise a payment; two wool price authorities.
**Fix:** one authority - feed the catalog price into the clip or assert equality
at load.

### F-14 · The layer carcass grade is published but not paid

**Evidence:** `src/farmbench/tools/registry/markets.ts` pays
`priceFor('spent-hens')` (1709-1711) but returns `carcassGrade` from
`calfCullGrade` (1671-1675) and `gradeMultiplier` (1997).
**Probe (seed 1):** `payoutCents: 150`, `carcassGrade: "B"`,
`gradeMultiplier: 0.9`. The 0.9 never applies. `process_livestock` +
`sell_product` does apply it to spent hens.
**Impact:** a misleading receipt and outlet inconsistency.
**Fix:** apply the grade or stop publishing it.

### F-15 · No pre-sale carcass grade or dressing readout

**Evidence:** the grades are computed inside `src/farmbench/tools/registry/markets.ts`
(`send_to_processing`, 1676-1724), `src/farmbench/tools/livestock/registry-livestock-depth.ts`
(633-656) and `src/farmbench/tools/registry/animal-care.ts` (1384-1400); no
observation field and no quote tool exposes them ("dressing" appears only in
markets.ts payout strings).
**Impact:** the agent commits a sale before seeing the grade or dressing that
sets its price.
**Fix:** add a read-only processing quote using the same helpers (grade, dressing,
slot, expected payout).

---

## Low

### F-16 · The fleece moisture-taint branch is unreachable

**Evidence:** `src/farmbench/engine/livestock-husbandry.ts#fleeceConditionGrade`
(1947) has exactly one caller, `src/farmbench/engine/animal-enterprises.ts#woolGradeForHerd`
(48), which always passes `moistureTaint = false`. Docs claim a tainted fleece
caps the grade at B/C.
**Fix:** derive taint from persisted fleece/storage state and pass it, or delete
the branch and the doc claim.

### F-17 · Docs say grade-C fish are blocked; the code sells them

**Evidence:** `lat.md/livestock-systems.md` line 135 vs
`src/farmbench/engine/animal-enterprises.ts#fishLotConsumptionBlock` (1540) and
`src/farmbench/engine/food-safety.ts#UNSOUND_LOT_GRADES` (530, no `C`); the
seed-1 probe sold 100 lb grade C for 42,500 cents.
**Fix:** correct the doc, or refuse grade C if that is the intent.

### F-18 · `FISH_GRADE_MULTIPLIERS` is a published alias with no caller

**Evidence:** `src/farmbench/engine/animal-enterprises.ts` line 115; only the
public barrel and `api-manifest.json` mention it.
**Fix:** delete it or use the plural name at the call sites.

### F-19 · The fish outlet has no standing or friction parity

**Evidence:** `src/farmbench/engine/animal-enterprises.ts#sellFish` posts
`cash`/`livestock_sales` only; `sell_product` calls `recordSaleReputation` and
its wrapper charges `spotSaleFrictionCents` (`src/farmbench/tools/registry/markets.ts:1095-1133`).
**Fix:** decide and document the fish buyer model; apply the shared seam if it
has one.

### F-20 · Direct channels bypass crop and capacity units for livestock products

**Evidence:** `src/farmbench/tools/registry/market-channels.ts` (539-555) admits
any livestock product to any `direct` channel; `src/farmbench/engine/direct-channels.ts#channelSaleUnit`
(37-42) books the channel's capacity unit (e.g. `bunch`) for a wool lot.
**Fix:** require channel acceptance per product and book capacity/labour in the
lot unit.
