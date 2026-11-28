# Stage 5 — Sale gate and price authority

Verifies engine-controlled pricing and identical gates at every outlet.

| Claim | Evidence | Class |
|---|---|---|
| Register price is engine-derived | `engine/value-added-processing.ts#finishedGoodPriceCentsPerKg:195-203` reads `PROCESSING_LINES[kind].salePriceCentsPerKg` | source-verified |
| Graded crop price from persisted value | `#gradedLotPriceCentsPerKg:314-320` = `round(valueCents/quantity)` | source-verified |
| `sell_direct` uses register and gate | `tools/registry/market-channels.ts:384,675-699` (gate, ignored caller keys) | source-verified |
| `sell_product` uses same authority | `tools/registry/markets.ts:125,171` (`finishedGoodPriceCentsPerKg`, `finishedGoodSaleGate`) | source-verified |
| Specialty outlet parity | `tools/registry/markets-specialty.ts:995` calls `finishedGoodSaleGate` | source-verified |
| Cash capped at grade-adjusted quote | `engine/market-sale-paths.ts#settledLotPriceCents:205-290` takes `min(bookedValue, gradeAdjustedQuote)` | source-verified |
| Prompt's "grade-dependent ¢/kg" absent for these four lines | No per-grade register in `PROCESSING_LINES`; doc drift — **PH-04** | source-verified |

**Trace:** `sell_direct`/`sell_product` → catalog channel → `finishedGoodSaleGate`/`gradedLotSaleGate` → `finishedGoodPriceCentsPerKg`/`settledLotPriceCents` → `postLedgerEntry` → cash/receivables → NAV. Caller price/grade keys appear in `ignoredArgs`.
**Verdict:** PASS with PH-04 (documentation drift only; price is caller-proof).
