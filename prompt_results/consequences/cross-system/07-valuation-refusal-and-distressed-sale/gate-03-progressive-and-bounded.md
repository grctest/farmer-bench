# Gate 03 — Progressive and bounded

Aging, grade decay, moisture dockage, standing drift and debt worsen under published clamps
with integer cents and quantities.

- Grade haircuts are shares of a reference price, applied in whole cents
  (`gradeDiscountFromPriceCents`, `market-sale-paths.ts:385-391`), and the adjusted price is
  floored at zero (`qualityAdjustedPriceCents`, `:398-406`).
- Moisture severe gate and drying gate come from the catalog profile
  (`elevator.ts:482-497`).
- Delivery-miss penalty is a published per-bushel rate
  (`DELIVERY_MISS_PENALTY_CENTS_PER_BU` = 8, `buyer-standing.ts:70`).
- Standing is clamped (`clampStanding`) and blended within a bounded regulator weight
  (`REGULATOR_COMPLIANCE_WEIGHT = 0.25`, `buyer-standing.ts:79-91`).
- Polluting/settlement liability is capped per tick (`WASTE_NIGHT_LIABILITY_CAP_CENTS`).

Verdict: **pass** (source-verified bounds and integer math).
