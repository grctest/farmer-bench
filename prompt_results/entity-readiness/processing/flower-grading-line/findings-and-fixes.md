# Findings and fixes — flower grading line (current source)

Severity-ranked; **source-verified** unless labeled. Frame: seed 7, `standard`, default opening, 365-day horizon; no runtime success claimed.

## FG-01 — Cull bunches are sellable at a florist outlet [High]

- **Evidence**: `engine/grade-discounts.ts:61-64` sets `florist_a: 0`, `florist_b: 0.08`, `florist_c: 0.22`, `cull: 0.65`; `engine/market-sale-paths.ts#settledLotPriceCents:205-290` applies the haircut and pays `min(bookedValue, gradeAdjustedQuote)` for any positive quote. No sale handler rejects `grade === 'cull'` for a florist channel (`tools/registry/market-channels.ts`, `tools/registry/markets.ts`, `tools/registry/markets-specialty.ts`).
- **Impact**: the prompt's "cull unsellable as a premium grade" invariant is only a price discount; a cull still books cash. Grade a > b > c holds, but cull is not barred.
- **Exact fix**: add a `CULL_FLOWER_GRADE` sale block in `sell_direct`/`sell_product` (and specialty outlet) when `lot.productId` is a flower crop and `gradeOf(lot) === 'cull'`, with `enablingTool: 'process_harvest_lot'`.
- **Positive regression**: an a/b/c graded bunch sells at strictly descending engine-derived prices.
- **Negative regression**: a cull bunch is rejected with `CULL_FLOWER_GRADE`, no cash/lot change, and the rejection discloses how to re-grade.

## FG-02 — Cooling/packing not bound to the grading line [Medium]

- **Evidence**: `tools/registry/storage.ts#holdFlowers:1034-1130` (exposed via `hold_flowers`) writes catalog-safe `holdingTempC`/`holdingRhPct` and ignores caller temp/RH/grade/price; `engine/crop-quality.ts:1019-1079` decays from those persisted conditions via `advanceFlowerQuality`. But `engine/postharvest.ts#processHarvestLot:397-562` never calls `holdFlowers` and stamps no holding conditions on the graded lot (`:488-505`), so running the grading line alone leaves quality preservation to a separate tool call.
- **Impact**: an agent that grades and immediately sells never engages the cool/pack step; quality preservation is reachable but not part of the advertised line.
- **Exact fix**: in `engine/postharvest.ts#processHarvestLot`, when `line.kind === 'flower_grading'`, stamp `storageQuality.holdingTempC`/`holdingRhPct` from the ornamental grain-handling profile (same logic as `holdFlowers`) on the graded lot, and return `enablingTool: 'hold_flowers'`.
- **Positive regression**: a freshly graded and cooled lot holds its florist grade across nights while a warm lot downgrades.
- **Negative regression**: a non-flower lot on the grading line is rejected `NON_ORNAMENTAL_LOT` with no holding stamp.

## FG-03 — Prompt id/authority drift [Low]

- **Evidence**: intended id `flower_grading_line` in `PROCESSING_LINES` does not exist; current source uses `POSTHARVEST_LINES.flower_grading` (`postharvest.ts:81-91`) with `build_postharvest_line`, while `bouquet` is a `PROCESSING_LINES` line (`value-added-processing.ts:146-158`).
- **Impact**: an agent following the prompt's symbol list will not find the line at the named location; the capability itself is present.
- **Exact fix**: documentation-only — restate the id and owning registry in the prompt/doc.
- **Positive regression**: `build_postharvest_line {lineKind:'flower_grading'}` creates a priced, NAV-bearing line.
- **Negative regression**: `build_processing_line {kind:'flower_grading'}` returns `UNKNOWN_PRODUCT` (correct, distinct authority).

## Now-fixed / resolved since the prompt was written

- **Line exists**: `POSTHARVEST_LINES.flower_grading` with intake guard (`postharvest.ts:81-91,417-420`).
- **Florist grades exist**: `flowerHarvestGrade` a/b/c/cull (`flower-quality.ts:53-65`), preserved through grading (`postharvest.ts:494-496`) and value-added (`value-added-processing.ts:756-764`).
- **No caller price at any outlet**: caller `priceCents`/`grade` keys echoed as ignored (`market-channels.ts:689-699`); price from `finishedGoodPriceCentsPerKg`/`settledLotPriceCents`.
- **Bouquet wired**: `PROCESSING_LINES.bouquet` reachable via `build_processing_line`/`process_value_added_batch`.
- **Nightly decay live**: `advanceFlowerQuality` called from `crop-quality.ts#advanceStoredCropQuality:1040-1049`, which is live via `agronomy.ts:1599`.
- **Cooling tool live**: `hold_flowers` stamps catalog temp/RH (`storage.ts:1034-1130`).

## Non-findings / verified-correct boundaries

`GRADE_DISCOUNTS` supports the whole emitted grade ladder; `settledLotPriceCents` caps cash at the graded quote; `postLedgerEntry` posts labour/energy from published rates; structures count once in NAV.
