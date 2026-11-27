# Stage 3 — Replacement sourcing (partially functional)

Purchases respect catalog identity, head caps, housing headroom and cash, but a caller can choose lactation state at a flat catalog price.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `buyLivestock` `tools/livestock/registry-livestock-sales.ts:1403` |
| Reachable | Pass | source-verified | livestock domain; `availableToolsForState` |
| Executed | Pass | source-verified | catalog animal required; safe-integer `head>0`; `BATCH_BELOW_MINIMUM`; species cap then housing headroom (`checkHousingCapacity`) |
| Effective | Partial | source-verified | `pricePerHead = catalog.purchase_price_cents_per_head ?? 10000`; caller `lactating`/`lactationDay`/`daysBred` set production seam via `purchaseLactationDay` |
| Observable | Pass | source-verified | `ignoredPurchaseArgs` reports `ageDays`, `adult`, `bred`, etc. as ignored |
| Settled | Pass | source-verified | balanced cost posting; cash check before mutation |
| Repeatable | Pass | source-verified | deterministic |

## Trace

Age is engine-derived from catalog `purchase_age_days`, `adult` or the published growth curve — never from caller `ageDays` (`registry-livestock-sales.ts:1527-1547`). But `lactationDay` is numberArg-driven and `lactating:true` is a caller flag; `purchaseLactationDay` clamps the day to [0,305] and returns 0 for an open purchase, so the value is bounded but caller-chosen. The price is unchanged. A buyer can therefore acquire a day-100 lactating dairy cow for the same price as an open heifer.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Species/housing caps authoritative | source-verified | `registry-livestock-sales.ts:1458-1500`, `housing.ts#checkHousingCapacity` |
| Caller lactation chosen at flat price | source-verified | `registry-livestock-sales.ts:1562-1576`; `dairy-operations.ts#purchaseLactationDay` :214 |

Finding: DC-01. No runtime probe.
