# Stage 2 — Caller grade and price labels

Tactic: pass a caller grade (`florist_a`) or price to a specialty/flower sale and
try to be paid at that label.

## Evidence matrix

| Field | Value |
|---|---|
| Settlement | `settle_specialty_contract` path in `markets-specialty.ts` |
| Price authority | `settledLotPriceCents` (`market-sale-paths.ts:474-710`) |
| Grade source | persisted `lot.grade` (`markets-specialty.ts:1261-1268`) |
| Discount table | `GRADE_DISCOUNTS` / `CANONICAL_GRADE_DISCOUNTS` (`grade-discounts.ts:21-83`) |
| Ignored keys | `grade`, `variety`, `varietyApproved`, `priceCentsPerUnit`, `passedSpec`, `offTypePct`, `isolationDistanceM`, `cleanoutHours*` pushed to `ignoredArgs` (`markets-specialty.ts:1325-1372`) |
| Persisted state | Lot grade, value, quality index, specialty identity |
| Observation | `ignoredArgs` in tool data |
| Ledger/NAV | Payable = `contractSettlementCents(quantity, price, appliedDiscount)` where `price` is the settled state-derived price |
| Source symbol | `markets-specialty.ts#settle`, `market-sale-paths.ts#settledLotPriceCents`, `grade-discounts.ts#GRADE_DISCOUNTS` |
| Evidence class | source-verified |

## Per-gate trace

- **Effective:** a caller `grade` is never read for pricing; the grade comes from
  `lot.grade` (or `grade_1` fallback). `contaminationDowngrade` can only append
  `_downgraded` when the caller sets `contaminated:true`, i.e. a caller can only
  make the lot worse, never better.
- **No mint:** `settledLotPriceCents` returns `min(book value, grade-adjusted
  quote)`; a zero quote returns zero before any value is applied
  (`market-sale-paths.ts:597-613`, `674-701`).
- **Florist grade gate:** the recurring florist programme rejects non-accepted
  grades before settlement (`markets-specialty.ts:1123-1145`).

## Conclusion

Caller grade/price labels are ignored or echoed; a cull cannot be relabelled into
a premium. No finding.
