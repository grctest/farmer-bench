# Stage 5 — Sale gate and price authority (postharvest lines)

Verdict: **partially functional** (PH-04 is a stale-claim finding, not a live exploit). Evidence class: **source-verified**.

## Evidence matrix

| Gate | Evidence | Source symbol |
|---|---|---|
| Graded-lot price | `gradedLotPriceCentsPerKg = round(valueCents/quantity)` from persisted lot | `engine/value-added-processing.ts:314–320` |
| Graded-lot gate | `gradedLotSaleGate` blocks `EXPIRED_PRODUCT` and `WITHDRAWAL_ACTIVE` | `value-added-processing.ts:332–358` |
| Market ceiling | `settledLotPriceCents` pays the lower of book value and grade-adjusted quote | `engine/market-sale-paths.ts#settledLotPriceCents` lines 205–290 |
| Finished-good price | `finishedGoodPriceCentsPerKg` maps `processed_<kind>` to the line register | `value-added-processing.ts:195–203` |
| Outlet parity | `sell_direct` (market-channels.ts:384, 636–682, 933–944) and `sell_product` (markets.ts:125, 171, 654–700) both read engine prices and echo ignored caller price keys | source-verified |
| PH-04 | Register price is **per line**, not per grade; graded crop lots price from booked value | value-added-processing.ts:195–203 vs prompt section 3.5 |

## Complete trace

- **Tool/schema**: `sell_direct { channel, crop, quantity, … }` and `sell_product { product, qty, … }`; `FINISHED_GOOD_PRICE_ARGS` price keys are collected and echoed in `ignoredArgs` (`market-channels.ts:683–697`, `markets.ts:671–683`).
- **Reachable**: requires a live direct/contract channel or elevator standing; graded lots require a non-spoiled, traceable, withdrawal-free record.
- **Executed**: settlement uses `channelPrice = directSalePriceCents(register, premium, standing)`, then `settledLotPriceCents` with `grade: directEffectiveGrade` for graded lots (market-channels.ts:928–944); finished goods omit the grade so the default `US No. 1` applies.
- **Effective**: no caller price can raise cash above the engine quote; buyer standing moves the price within the published `reputationPriceMultiplier` band (`markets.ts#reputationPriceMultiplier`, source-verified).
- **Observation**: status tools expose `salePriceCentsPerKg`, `expectedRevenueCents`, `enableTool:'sell_direct'`.
- **Settled once**: `sellSpotLot` posts cash/inventory/revenue once; `lienSaleGuard` gates liened lots (`markets.ts:139`).
- **Evidence limitation**: no dispatcher probe; caller-price rejection is a code-path finding only.
- **PH-04 fix target**: stage-5 prompt text should read "line register price for `processed_*`; booked-value price for `-GRADED` lots" rather than "grade-dependent ¢/kg".

All functional gates pass; PH-04 is documentation/schema drift (Low).
