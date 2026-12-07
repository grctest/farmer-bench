# Stage: Yield factor mechanics

Verdict: **Fully functional**

Every documented factor term is present and reaches settlement from persisted state.

| Term | Source symbol | Evidence |
|---|---|---|
| base 0.25 + age/(bearingAge*1.5) | `#perennialBlockFactor` (1284-1285) | source-verified |
| unpruned x0.85 | 1286 | source-verified |
| overload x(1-min(0.25,(load-target)*0.005)) | 1287-1290 | source-verified |
| frost injury drag | 1292-1296 | source-verified |
| disease/stand health drag | 1297-1299 | source-verified |
| biennial x(1-0.12) only when last > mean over non-advisory, non-skipped history | 1300-1308 | source-verified |
| noise x(0.97 + noise*0.03) | 1309-1316 | source-verified |
| clamp [0.6,1.2], round 1e-3 | 1317 | source-verified |
| history bounded to 4 | `#MAX_BLOCK_YIELD_HISTORY` (233), `#recordBlockYield` (560-600) | source-verified |

Trace: the factor is consumed by `harvestBlock` (887) for quantity and grade and by `agronomy.ts` (1763) for annual stands; the wrapper `perennialQualityFactorForField` is read by `observability.ts` (544). `recordBlockYield` clamps each score to <=1, drops advisory and skipped entries from the biennial mean, and keeps the last four records. A harvest records a real entry and backfills skipped markers for missed bearing years, so a skipped year cannot become a phantom average. All terms are source-verified; none was runtime-probed.
