# Stage 5: Sale gate and price authority

Verdict: **Partial** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `sell_direct` and `sell_product` | `src/farmbench/tools/registry/market-channels.ts`; `src/farmbench/tools/registry/markets.ts` |
| Reachable | A processed lot in inventory | same |
| Executed | Price from `finishedGoodPriceCentsPerKg` (8,500c/kg for cheese) | `value-added-processing.ts:206` |
| Effective | `finishedGoodSaleGate` blocks spoiled lots; caller prices ignored | `:625`; `lat.md/crop-operations.md#Value-added processing` |
| Observable | Sale data reports engine price | same |
| Settled | Cash/crop-sales ledger entry once | same |
| Repeatable | Pledged lot needs a release | `lat.md/crop-operations.md#Value-added processing` |

## Trace and notes

- The finished-good price is engine-owned, and `sell_direct` guards by resolved lot id so a pledged lot cannot dodge the lien.
- **F-03 (Medium):** `sell_product` has no lot selector (CL-06), so an agent cannot choose among several `processed_cheese` lots and the first matching lot is consumed; combined with spoilage this can sell the wrong lot.
- The grade on the lot is the static line grade (F-01), so the sale price is constant regardless of source quality.

Findings: F-03.
