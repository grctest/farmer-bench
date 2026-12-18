# Stage 5 · Grade multipliers

**Lens question:** check `gradeMultiplier` and `GRADE_MULTIPLIERS`; are they
consumed by animal-product sales?

## What works

`GRADE_MULTIPLIERS` (market-sale-paths.ts:729) is derived from the canonical
`GRADE_DISCOUNTS` table (grade-discounts.ts:15) as
`clamp(round((1 − discount) * 1000) / 1000, 0, 1.5)`. `gradeMultiplier`
(market-sale-paths.ts:744) reads it first (`GRADE_MULTIPLIERS[grade]`) and falls
back to `1 − gradeDiscountRate(grade)` for unknown labels, clamped to
`[0.25, 1.5]`. The band values are therefore read on every call.

Live animal-product consumers (each traced to a registered tool):

| Consumer | Caller chain |
|----------|--------------|
| `animal-enterprises.ts:286` (`shearWool`) | `shear_wool` tool → wool lot book value |
| `animal-care.ts:658` (husbandry shear) | `manage_livestock`/`animal-care` → wool lot |
| `markets.ts:1693/1698/1706` (`send_to_processing`) | feedlot/swine/broiler carcass payout |
| `registry-livestock-depth.ts:410` (auction) | `manage_livestock action=auction` for sheep |
| `registry-livestock-depth.ts:784` (processor delivery) | `manage_livestock action=processor_delivery` |
| `livestock-processing.ts:1098` (`calfPreSaleQuote`) | `get_calf_quote` / foundation readout |
| `registry-apiary-harvest.ts:283/286/308`, `registry-livestock-sales.ts:245/1552` | honey grade validation and readout |

Fish deliberately uses its own `FISH_GRADE_MULTIPLIER` table (1.1 / 1 / 0.85,
animal-enterprises.ts:109) rather than `GRADE_MULTIPLIERS`; the two ladders encode
different economics and are not mixed on one lot.

## What is broken or missing

### F-05 (high) · The live auction treats per-head catalog prices as per-pound

`auctionBookValueCentsPerHead` (src/farmbench/tools/livestock/registry-livestock-depth.ts:141-169)
does:

```
const pricePerLb = product.base_price.amount_cents / (unit === 'dozen' ? 12 : 1);
const rawValue   = Math.round(pricePerLb * weightLb * 0.74);
```

For products priced **per head** (`spent-hens` 150, `cull-cow` 140,000,
`beef-calf` 150,000, `piglet` 5,000) it multiplies the per-head price by live
weight in pounds. The `0.74` dressing share is also applied to every species,
including layers and dairy cows where it is meaningless.

Seed-1 dispatcher probe (`manage_livestock action=auction` on the opening layer
herd, 1 head, `avgWeightKg` absent → default 2 kg):

```
layer herd H-001 head 60 avgWeightKg undefined
auction OK {"sold":true,"head":1,"winningBidCentsPerHead":538,
            "grossCents":538,"feeCents":161,"netCents":353,...}
```

One spent hen, catalogued at 150 c/head, hammers at 538 c/head. The same code
path multiplies `cull-cow`'s 140,000 c/head by ~1,323 lb × 0.74 for a 600 kg dairy
cow. Read-side tools disagree: `get_cull_quote` and `get_auction_quote` use
`defaultCullPriceCentsPerHead` (per kg × weight), which is the correct basis.

**Fix:** branch on `product.base_price.unit`: `head` → use the per-head price
directly (times welfare/late-sale factors), `lb` → weight × the species dressing
share. Add a unit regression for a per-head cull product.

### F-06 (high) · Sold-out lots stay in inventory and their grade contaminates later sales

`sellLivestockProduct`'s inventory map (registry-livestock-sales.ts:1301-1329)
reduces a fully sold lot to `quantity: 0` instead of removing it, and the lot
selector (line 616) filters only by product and unit. `worstGrade` (line 653)
and `lotFoodSafetyBlock` (line 619) therefore still see the depleted husk's grade
and holds.

Seed-1 dispatcher probe: after a grade-C wool clip sold out, a fresh grade-A
10 lb clip was injected and sold:

```
wool husks after sale: [{"id":"WOOL-0-H-002","quantity":0,"grade":"C"}]
sell grade-A clip OK {"quantitySold":10,"priceCentsPerUnit":81,
                      "revenueCents":830,"bookValueCents":1130}
```

The grade-A clip paid 81 c/lb (the stale C rate) instead of 113 c/lb: a 28% loss
caused by the husk. The same applies to every livestock product (meat-chicken,
graded-carcass, pork, …) and to any hold stamped on the husk.

**Fix:** drop zero-quantity lots from the mapped inventory (or filter
`quantity > 0` when selecting lots and computing `worstGrade`).

### Note · Auction grade transmission is sheep-only

In the auction outlet the carcass grade is applied only to sheep
(registry-livestock-depth.ts:405-410: `sheepAuctionGrade === null ? baseCentsPerHead : base × gradeMultiplier(...)`).
Feedlot, swine, broiler and cull-cow herds auction at the ungraded book value,
while the processor outlets apply their grades. Grade-to-price transmission is
therefore outlet-dependent for the same animal.

## Evidence

- `src/farmbench/engine/market-sale-paths.ts#GRADE_MULTIPLIERS`,
  `#gradeMultiplier`, `#gradeDiscountRate`
- `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS`
- `src/farmbench/tools/livestock/registry-livestock-depth.ts#auctionBookValueCentsPerHead`
- `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`
- `src/farmbench/tools/registry/markets.ts` (carcass grades, lines 1658-1724)
- Probes: seed 1, `/tmp/opencode/probe-auction-unit.ts` (organic auction) and
  `/tmp/opencode/probe-wool-husk.ts` (organic clip sale then injected grade-A lot).
