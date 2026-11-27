# Stage 6 — Caller-proof pricing at every outlet (`flower_grading_line`)

Verdict: **partially functional** (caller-proof yes, grade-dependent no). Evidence class: **source-verified**.

## Evidence matrix

| Gate | Evidence | Source symbol |
|---|---|---|
| No caller price | `sell_direct` and `sell_product` collect `FINISHED_GOOD_PRICE_ARGS` into `ignoredArgs` | `market-channels.ts:683–697`; `markets.ts:671–683` |
| Engine register | `finishedGoodPriceCentsPerKg('processed_bouquet')` = `PROCESSING_LINES.bouquet.salePriceCentsPerKg` (4,200¢/kg) | `value-added-processing.ts:195–203` |
| Grade table | `GRADE_DISCOUNTS` is canonical: a=0, b=0.08, c=0.22, cull=0.65 | `engine/grade-discounts.ts:21–65` |
| Grade reaches market quote | `settledLotPriceCents` applies `qualityAdjustedPriceCents` with the lot's `grade` | `engine/market-sale-paths.ts:205–290` |
| Bouquet gap | For finished goods `sell_direct` calls `settledLotPriceCents` **without** a `grade` key, so the default `US No. 1` (0 discount) applies | `market-channels.ts:933–944` |
| Sale gate | `finishedGoodSaleGate` checks traceability/withdrawal; `sell_product` adds `EXPIRED_PRODUCT` and `UNKNOWN_LOT` lineage checks | `value-added-processing.ts:417–451`; `markets.ts:128–190` |
| Buyer band | `reputationPriceMultiplier` moves price within published bounds | `market-sale-paths.ts:230–244` |

## Complete trace

- **Tool/schema**: no price argument is admitted at any sale outlet; price-like keys are echoed as ignored.
- **Reachable**: channel standing, capacity, certification and lineage gates run before settlement.
- **Execution**: register price → channel premium/standing → `settledLotPriceCents` → `sellSpotLot`.
- **Effective**: caller cannot mint cash; however grade a and grade c bouquets settle at the same register price because grade is omitted.
- **Observation**: status exposes `salePriceCentsPerKg`; `get_programs`-style grade readout missing at sale.
- **Settlement once**: one `sellSpotLot` per call.
- **Exact fix**: in `engine/market-sale-paths.ts#settledLotPriceCents` call sites for finished goods (`market-channels.ts:933`, `markets.ts:592`, `logistics.ts:1627`), pass the persisted `lot.grade` when it is a florist grade so `GRADE_DISCOUNTS` applies; keep the price otherwise engine-derived.
- **Positive regression**: `florist_a` bouquet settles strictly above `florist_b` and `florist_c`; `cull` is refused or priced at the published 0.65 haircut.
- **Negative regression**: a caller `priceCents`/`grade` argument is ignored and cannot raise cash or relabel a cull.
