# 07 — Public sale: engine-derived quote, caller prices rejected

Stage question: call `sellLivestockProduct`; confirm the engine-derived quote is
used and caller-supplied prices are rejected.

## Source trace

- `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`
  (line 481) is the single settlement engine for livestock products.
- Entry points: `src/farmbench/tools/registry/markets.ts:1537` (`sell_product`)
  and `src/farmbench/tools/registry/market-channels.ts:1119`
  (`sell_direct`, reusing the same path so "quarantine, residue testing,
  certification and welfare pricing stay identical").
- Base quote: `livestockProductBaseQuoteCents(product)` reads the catalog
  `base_price`; `settledLotPriceCents({ quantity, grade, marketPriceCentsPerUnit,
  basePriceCentsPerUnit })` is the only price authority. There is no exchange
  quote in `state.market` for livestock products in the seed-1 run, so the
  catalog price is used.
- Caller price guard: `PRODUCT_PRICE_ARGS` (line 211) is a set of nine
  price-like keys (`price`, `priceCents`, `priceCentsPerUnit`, `pricePerUnit`,
  `unitPriceCents`, `pricePerKg`, `priceCentsPerKg`, `pricePerHead`,
  `priceCentsPerHead`). If any appears in `args`, `sellLivestockProduct` returns
  `INVALID_SALE { field, reason: "product price is catalog-controlled" }`
  (lines 523-533) **before** touching inventory.
- `ignoredCallerArgs` (line 492) echoes `grade`, `buyerStanding`,
  `qualityStamp`, `scc`, `milkFatPct`, `honeyGrade`, `lotId`, `weightKg`, … as
  ignored.
- Post-base stages, applied once (lines 1348-1352):
  `settlementStageMultiplier = (1 + certificationPremiumPct/100) *
  welfareMultiplier * honeyGate.priceMultiplier *
  (eggs ? shellQualityMultiplier * eggHousingPremium : 1)`.
- The sale response carries `welfareScore`, `welfareMultiplier`,
  `priceCentsPerUnit`, `revenueCents`, `productQualityMultiplier`,
  `ignoredCallerArgs`, and the provenance/residue rows.

## Runtime evidence (`--seed 1`, arm `CALLER_PRICE` + `SELL_HIGH`/`SELL_LOW`)

```
sell_product { product:"eggs", quantity:12, priceCentsPerUnit:999999 }
  -> INVALID_SALE { field:"priceCentsPerUnit",
                    reason:"product price is catalog-controlled" }

sell_product { product:"eggs", quantity:12, grade:"premium",
               buyerStanding:"preferred", premiumPct:99 }
  -> OK; priceCentsPerUnit:320 (catalog), welfareScore:75,
     welfareMultiplier:1.023, revenueCents:327,
     ignoredCallerArgs:["grade","buyerStanding"]

manage_livestock { action:"sell", herdId:"H-001", head:1,
                   priceCentsPerHead:9999999 }
  -> OK; priceCentsPerHead:128 ("cull-value-default"),
     ignoredArgs:["priceCentsPerHead"], welfareScore:75,
     welfareMultiplier:1.023

send_to_processing { herdId:"H-001", headCount:1, grade:"A",
                     avgWeightKg:999, transportHours:0 }
  -> OK; ignoredArgs:["avgWeightKg","grade","transportHours"];
     engine payout 149 vs base 150; welfareMultiplier 1.023
```

All four entry points refuse or ignore caller pricing and use the engine quote.

## Verdict: pass

- Caller-supplied product prices are **rejected** before any state change.
- Caller grade / buyer-standing / weight / transport attestations are echoed as
  ignored and do not enter the price.
- The welfare multiplier is applied exactly once in the settlement stage and
  reported in the response.

## Gaps / fixes

- **Finding L-3 (low): `premiumPct` is silently dropped.** Passing
  `premiumPct: 99` to `sell_product` is ignored (it never enters
  `settlementStageMultiplier`) but does not appear in `ignoredCallerArgs`
  because `LOT_OUTLET_OVERRIDE_KEYS` (`src/farmbench/engine/food-safety.ts:708`)
  has no `premiumPct` key. Fix: add `'premiumPct'`, `'eggPremiumPct'` and
  `'welfarePremiumPct'` to `LOT_OUTLET_OVERRIDE_KEYS` so the refusal is visible.
- **Note: the direct sale channel bypasses the processor welfare
  floor.** `sell_direct` routes through `sellLivestockProduct`, so it applies
  the welfare multiplier but no 50 floor. That matches the documented rule
  (`lat.md/livestock-systems.md`), just call it out so the agent does not expect
  a refusal on a low-welfare direct sale.
- **Finding L-1 (low): sales quotes do not include the welfare multiplier.**
  `sales.saleableLots[].netQuoteCentsPerUnit` is the base/grade quote; the
  welfare-adjusted price is only derivable from `herds[].welfare`. Same fix as
  [03-premium-helper.md](03-premium-helper.md).
- **Note (not a defect): eggs are quoted per dozen.** `sell_product` accepts
  `quantity` in eggs and settles `quantity / 12` dozens (`unitsPerPriceUnit`).
  The response returns `quantitySold: 12`, `priceUnit: "dozen"`, which the probe
  verifies.
