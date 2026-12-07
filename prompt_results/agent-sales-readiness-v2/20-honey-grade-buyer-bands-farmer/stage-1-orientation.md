# Stage 1 — Orientation

Question: does `buildObservation` show honey grade, buyer standing, capacity bands and sale
terms before a sale?

## Evidence matrix

| Item | Symbol | Evidence | Class |
|---|---|---|---|
| Credentials slice | `observe-views.ts:1185-1224` | Exposes `honeySaleBlocked`, `honeyGrade` (grade, moisture, priceMultiplier) and `honeyBuyerPremiumPct` from the lead hive band. | source-verified |
| Grade source | `apiary-quality.ts#honeyGradeFromHiveState` (691) read at `observe-views.ts:1195` | State-derived, not caller-supplied. | source-verified |
| Buyer standing slice | `observe-views.ts:1245-1246` | Counterparty band, score, price/terms multipliers, enabling tool `get_market_standing`. | source-verified |
| Capacity band | sale gate `registry-livestock-sales.ts:995-1034` | Capacity is enforced at sale; the pre-sale slice discloses band and premium but not the lb cap per band. | source-verified |

## Trace

Grade, price multiplier, premium percent and standing are visible before the sale. The one
orientation gap is that the exact pound capacity per band is only revealed when the gate refuses
a partial sale (the response returns `saleableLb`), not in the standing slice.

## Verdict: Functional
