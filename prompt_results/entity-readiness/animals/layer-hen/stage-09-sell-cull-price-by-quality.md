# Stage 9 — When to sell or cull, and price by quality

Verdict: works. Evidence: source-verified.

`livestock-cohorts.ts#cullClassForHerd:1383-1398` marks `spent_hen` from persisted `ageDays >= 400 || conditionScore <= 2 || healthPct < 70`, with `monthsLate` capped at 12; it is consumed by `get_herd_status` (`observe-views.ts:851`), `registry-livestock.ts:2047`, `animal-care.ts:974,1140` and `markets.ts:1152`. `livestockSaleGate:274-411` blocks on standstill, quarantine, withdrawal and maturity, with specific codes and enabling tools; no outlet accepts a caller grade/price override (`processorDeliveryAcceptance:738-781`).

Economics: spent hens at 150¢/head, eggs at 320¢/dozen × range premium (catalog prices), so quality/condition changes realized cash. Selling too early forfeits remaining lay; culling past the 12-month cap wastes feed. Guard paths use non-destructive rejection codes and leave state unchanged.
