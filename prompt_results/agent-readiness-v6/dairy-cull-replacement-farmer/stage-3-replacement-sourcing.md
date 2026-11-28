# Stage 3 — Replacement sourcing (Partially functional)

Buying and rearing respect housing caps and honest age/weight baselines, but caller lactation state is priced at the fixed open-heifer price.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `buy_livestock` registered; `HOUSING_KINDS`/`HOUSING_FULL`/`checkHousingCapacity` (`engine/housing.ts`) |
| Executed | Pass | source-verified | `buyLivestock` (`registry-livestock-sales.ts`) checks species caps, cash, genetics records |
| Effective | Fail | source-verified | `lactationDay = purchaseLactationDay({lactating:input['lactating']===true, lactationDay:numberArg(...)})` (`:1562-1565`) but price `purchase_price_cents_per_head ?? 10000` (`:1569-1570`) (DC-01) |

## Trace

`purchaseLactationDay` (`dairy-operations.ts:214`) clamps caller lactation day to 0..305; the purchased herd starts at that day with a fixed catalog price. Productive head can therefore be acquired without a production premium. Housing capacity is enforced, and genetics IDs are unique.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Caller lactation at fixed price | source-verified | `registry-livestock-sales.ts:1562-1576` |

Finding DC-01 (high). No runtime probe.
