# Stage 9 - Sell or cull, and price by grade

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Cull class | `src/farmbench/engine/livestock-cohorts.ts#cullClassForHerd` dairy branch (`dairy_cow` cull class + monthsLate from production/health/open) | source-verified |
| Sale gate | `livestockSaleGate` applies `saleBlocked` reasons (withdrawal, HPAI hold, standstill, SCC) to milk and cow outlets | source-verified |
| Distinct prices | milk per lb/components; beef-calf and cull-cow per head; manure per kg | source-verified |
| No override | caller price/grade keys ignored; lot truth settles | source-verified |
| Transport welfare | `transportWelfare` exists in `livestock-welfare.ts` | source-verified |

## Findings

None new. Milk under a tank dump or a hold cannot settle as premium because `milkAndBlock` runs before the lot.
