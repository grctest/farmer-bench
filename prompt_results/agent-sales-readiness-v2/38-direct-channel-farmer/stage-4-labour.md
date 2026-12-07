# Stage 4 - Labour

Is `directLabourCostCents` deducted as a real cost of packing and delivery?

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Helper | `src/farmbench/engine/direct-channels.ts:129-144` | source-verified |
| Rate | `DIRECT_LABOUR_CENTS_PER_HOUR = 1_800` (`:12`) | source-verified |
| Affordability pre-check | `src/farmbench/tools/registry/market-channels.ts:1138-1146` returns `INSUFFICIENT_FUNDS` before sale | source-verified |
| Ledger posting | `market-channels.ts:1163-1189` debit `labor`, credit `cash` | source-verified |
| Livestock branch | charged at `:913-921`, posted at `:968-994` | source-verified |
| Catalog minutes | `labour_minutes_per_unit` in `markets.json` | source-verified |

## Trace

`directLabourCostCents(minutesPerUnit, quantity)` = `round(minutes * quantity * 1800 / 60)`. The handler refuses the sale when labour exceeds cash, sells the lot, then posts the labour expense and decrements cash by the same amount. Net cash = sale proceeds minus labour. No caller can supply the hourly rate or minutes.

## Result

Functional. Labour is a real cash cost, not a memo, on both the crop and livestock branches.
