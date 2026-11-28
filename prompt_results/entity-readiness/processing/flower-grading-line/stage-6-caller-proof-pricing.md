# Stage 6 — Caller-proof pricing at every outlet

Verifies no outlet accepts a caller price and grade a > b > c.

| Claim | Evidence | Class |
|---|---|---|
| Engine quote authority | `finishedGoodPriceCentsPerKg` (`value-added-processing.ts:195-203`), `settledLotPriceCents` (`market-sale-paths.ts:205-290`), `GRADE_DISCOUNTS` (`grade-discounts.ts:61-64`) | source-verified |
| `sell_direct` ignores price/grade keys | `tools/registry/market-channels.ts:689-699` echoes `ignoredArgs` from `FINISHED_GOOD_PRICE_ARGS`/`grade` | source-verified |
| `sell_product` uses same quote/gate | `tools/registry/markets.ts:125,171` | source-verified |
| Specialty outlet parity | `tools/registry/markets-specialty.ts:995` | source-verified |
| Grade a > b > c | haircuts 0 < 0.08 < 0.22; payable capped at `min(bookedValue, gradeAdjustedQuote)` | source-verified |
| Cull still sells (discounted) | no cull rejection; 0.65 haircut — FG-01 | source-verified |

**Trace:** sale tool → channel/certification gates → `finishedGoodSaleGate`/`gradedLotSaleGate` → `settledLotPriceCents` → `postLedgerEntry(cash/receivables)` → NAV. Caller price never enters cash math.
**Verdict:** PARTIAL — caller-proof price holds; cull saleability is FG-01.
